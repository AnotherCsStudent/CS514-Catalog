# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

SDSU course catalog and planner covering every subject (CS 514 team project). Deployed on Netlify: https://theteamwiththenamesdsucatalog.netlify.app/. A user guide PDF lives at the repo root.

The repo has two independent halves that are **not currently wired together**:

- `Frontend/` — React 19 + Vite SPA. This is what is deployed.
- `Backend/` — Python (README specifies Python 3.14.6) scripts for loading course data into SQLite. `main.py` is a placeholder. There is no server: the frontend downloads the SQLite file and queries it in the browser with sql.js.

## Commands

Frontend (run from `Frontend/`):

```bash
npm install
npm run dev       # Vite dev server
npm run build     # production build to dist/
npm run lint      # ESLint (flat config in eslint.config.js)
npm run preview
```

There is no test suite in either half.

Course database (stdlib only; rebuilds `Backend/data/data.db` from the catalog CSV plus program curriculum CSVs and copies it to `Frontend/public/data/data.db`, which the site loads):

```bash
python3 Backend/src/csv_to_db.py   # --catalog Backend/data/sdsu_all_courses.csv, --program "Computer Science major=Frontend/src/data/sdsu_cs_curriculum.csv" (repeatable)
```

The catalog CSV comes from `Backend/src/scrape_all_courses.py` (catalog.sdsu.edu). Its output needs cleanup, done in `csv_to_db.py`: prerequisite text runs on into the description and page footer, descriptions carry a stray units number, and ~300 unreadable pages have the title inside `course_code` (`MATH 150&nbsp;-&nbsp;Calculus I`) and no other data. A program CSV's rows replace the catalog's text for its courses.

Class schedule scraper (run from `Backend/`; scrapes SDSU's public guest class search with Playwright):

```bash
python3 -m venv .venv && .venv/bin/pip install -r scraper/requirements.txt && .venv/bin/python -m playwright install chromium
.venv/bin/python scraper/scrape_schedule.py --subjects CS     # one subject; omit --subjects for all (several hours)
.venv/bin/python scraper/build_dataset.py                     # -> Frontend/public/data/schedule-2273.json
```

The scraper is resumable (finished courses in `data/schedule/2273/courses/` are skipped; subjects in `subjects_done.txt` are skipped) and writes validation issues to `problems.jsonl`. Raw pages (`raw/*.html.gz`) can be re-parsed with `scraper/parse_course.py`. Site quirks it depends on: searches cap at 75 courses (it splits by catalog-number prefix, e.g. `CS 1`), the "Open Classes" filter is on by default and is unticked, and course pages only load after a search in the same session. Spring 2027 = term code `2273`, institution `SDCMP`.

Note: `csv_to_db.py` drops and recreates its tables. After editing a CSV, rerun it; the frontend never reads the CSVs directly.

## Architecture

The frontend is a client-only course planner (no backend calls). All user state lives in the browser. `main.jsx` awaits `loadSchedule()` (`data/load.js`, fetches `public/data/schedule-2273.json` and queries `public/data/data.db` with sql.js) before rendering; `data/courses.js` and `data/sections.js` export `let` bindings filled by `initCourses`/`initSections`, so read them at call time, never at module load.

**Data (`Frontend/src/data/`):**
- `courses.js`: every course in the catalog database or the scraped schedule (~5,100, all subjects), filled by `initCatalog` (rows from `load.js`, whose queries alias columns back to the CSV's snake_case names) and `initCourses`. Course objects use snake_case names (`course_code`, `course_title`, `description`, `prerequisites`, `catalog_url`) plus `unitsMin`/`unitsMax`, `subject`/`subjectName`, `level` (`lower`/`upper`/`500`/`grad`), `career`, `offered` (has sections this term), and `requirements: [{program, group}]` from the database's program lists. Titles prefer the schedule (topics courses name this term's topic); descriptions prefer the catalog. `prerequisites` is `null` when there is no catalog entry, `""` when the catalog lists none. Also exports `offeredCourses`, `subjects` (`{code, name, offered}`, sorted by name), `programs` (`{name, groups}`), `findCourseCode` and `matchesQuery` (space-insensitive code search).
- `sections.js`: a "section" is one SDSU class **option** (the classes enrolled together, e.g. lecture + lab). Id is `"<course code>#<class numbers joined by ->"`. It has `classes[]` (each with its own meetings, room, instructor, seats) and a flattened `meetings[]` (`{days, start, end, component, room, classNbr}`, minutes since midnight). All time logic (overlap, calendar, filters, .ics) works on `meetings`. Topics courses (one code, several SDSU course ids, e.g. ENS 122 Sailing/Surfing) are merged by `build_dataset.py`; their options carry `topic` and their own `unitsMin`/`unitsMax`. `TERM` comes from the dataset (`start`/`end`, `scrapedTo`).
- `prerequisites.js`: hand-structured version of the Computer Science major's prerequisite text, keyed by course code. Each course has `all` groups (AND) of `anyOf` options (OR), optional `concurrent` groups, uncheckable `notes`, and a non-course `alternative`. Must be kept in sync by hand with `sdsu_cs_curriculum.csv`; every course in a program list needs an entry. Every other course shows only the catalog text.

**Logic (`Frontend/src/lib/`, pure functions):** `time.js` (day parsing, minutes, overlap), `schedule.js` (resolve stored items, conflicts, `autoArrange` backtracking search for a conflict-free section assignment, `summarize`), `prereqs.js` (`evaluatePrereqs` → status `none`/`met`/`coreq`/`missing`/`review`, or `unknown` for courses without structured prerequisites; `canTake`; `prerequisiteText`), `ics.js` (weekly recurring calendar export), `share.js` (schedule encoded as base64url JSON in the `/shared?s=` link).

**State (`Frontend/src/state/`):** `plannerReducer.js` holds the reducer and `localStorage` persistence (key `cs-course-planner:v1`). State: `schedules[]` (each `{id, name, items: [{code, sectionId, units}]}`), `activeId`, `completed[]` (course codes, may include non-catalog codes like `MATH 141`), `unitLimit`. `PlannerProvider.jsx` derives `items` (resolved active schedule), `conflicts`, `eligibility(code)` and `conflictsFor(section)`; consume it with `usePlanner()` from `PlannerContext.js`.

**Routing:** `react-router-dom` `BrowserRouter` (`main.jsx`), routes in `App.jsx`: `/` planner (courses offered this term; filters live in URL search params), `/catalog` (all courses, including those not offered; also URL params), `/schedule`, `/compare`, `/progress` (completed courses, program checklists), `/shared`, plus project pages (`/overview`, `/about`, `/blog`, `/files`). `public/_redirects` provides the Netlify SPA fallback.

**Styling:** plain CSS. Design tokens (light + dark via `prefers-color-scheme`) in `index.css`; component styles in `App.css`. Course colors are `.color-0`…`.color-7` setting `--item-color`.

**Backend schema (SQLite, `Backend/data/data.db`, committed, copied to `Frontend/public/data/data.db`):** `Courses(courseCode PK, courseTitle, courseDescription, units TEXT (e.g. `1-3`), catalogUrl)`, `CoursePrereq(courseCode, prereq)` where `prereq` is the catalog's prerequisite text (not parsed into course codes; rows only when non-empty), and `ProgramRequirement(program, courseCode, requirement)` where `program` is a display name (`Computer Science major`) and `requirement` the catalog section (`Preparation for the Major`, `Major > Upper Division Major Electives > A. Computer Systems`, ...).
