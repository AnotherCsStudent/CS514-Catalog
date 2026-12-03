import argparse
import csv
import html
import os
import re
import shutil
import sqlite3

'''
Builds the course database from CSV files (overwriting its tables) and copies
it to Frontend/public/data/ so the website can query it in the browser.

Inputs:
  --catalog   every course in the SDSU catalog (scrape_all_courses.py output):
              title, description, units, prerequisite text, catalog link.
  --program   "Name=path.csv", repeatable: the courses in one degree program's
              requirements, with a curriculum_section column (format of
              Frontend/src/data/sdsu_cs_curriculum.csv). Its rows also replace
              the catalog's text for those courses, which is cleaner.

ex: python3 Backend/src/csv_to_db.py
    python3 Backend/src/csv_to_db.py --program "Computer Science major=Frontend/src/data/sdsu_cs_curriculum.csv"
'''

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO_DIR = os.path.dirname(BACKEND_DIR)
DEFAULT_CATALOG = os.path.join(BACKEND_DIR, 'data', 'sdsu_all_courses.csv')
DEFAULT_PROGRAMS = [
    f"Computer Science major={os.path.join(REPO_DIR, 'Frontend', 'src', 'data', 'sdsu_cs_curriculum.csv')}",
]
DATABASE_PATH = os.path.join(BACKEND_DIR, 'data', 'data.db')
FRONTEND_DB_PATH = os.path.join(REPO_DIR, 'Frontend', 'public', 'data', 'data.db')

SCHEMA = """
CREATE TABLE Courses (
    courseCode TEXT PRIMARY KEY NOT NULL,
    courseTitle TEXT,
    courseDescription TEXT,
    units TEXT,                 -- text because some are ranges, e.g. "1-3"
    catalogUrl TEXT
);
CREATE TABLE CoursePrereq (
    courseCode TEXT NOT NULL REFERENCES Courses(courseCode),
    prereq TEXT NOT NULL,       -- free text from the catalog
    PRIMARY KEY (courseCode, prereq)
);
CREATE TABLE ProgramRequirement (
    program TEXT NOT NULL,      -- display name, e.g. "Computer Science major"
    courseCode TEXT NOT NULL REFERENCES Courses(courseCode),
    requirement TEXT NOT NULL,  -- catalog section, e.g. "Preparation for the Major"
    PRIMARY KEY (program, courseCode)
);
"""

# Cleanup for scrape_all_courses.py output.
FOOTER = "Print (opens a new window)"
TITLE_IN_CODE = "&nbsp;-&nbsp;"
UNITS_RE = re.compile(r"\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?")
# The units line ends up in the description: "...exercises. 3 Typically Offered: Fall"
STRAY_UNITS_RE = re.compile(
    r"(?<=[.!?)\]])\s+\d+(?:-\d+)?"
    r"(?=\s+(?:Typically Offered:|Maximum Credit|Note:|Course Designations:)|$)"
)


def clean_text(text: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(text or "")).strip()


def clean_prerequisites(text: str, description: str) -> str:
    """The scraped prerequisite text runs on into the description and the page
    footer: cut it where the rest is description text."""
    text = clean_text(text).split(FOOTER)[0].strip()
    if description:
        for word in re.finditer(r"(?<=\s)\S", text):
            tail = text[word.start():]
            if len(tail) < 30:
                break
            if tail in description:
                return text[:word.start()].strip()
    return text


def catalog_course(row: dict) -> dict:
    code = clean_text(row['course_code'])
    title = clean_text(row['course_title'])
    # Pages the scraper could not read have the title in the code and no data.
    if TITLE_IN_CODE in row['course_code']:
        code, _, title = (clean_text(part) for part in row['course_code'].partition(TITLE_IN_CODE))
    description = clean_text(row['description'])
    units = clean_text(row['units'])
    return {
        'code': code,
        'title': title,
        'description': STRAY_UNITS_RE.sub('', description),
        'units': units if UNITS_RE.fullmatch(units) else '',
        'prerequisites': clean_prerequisites(row['prerequisites'], description),
        'catalog_url': clean_text(row['catalog_url']),
    }


def read_csv(path: str) -> list:
    with open(path, newline='', encoding='utf-8') as file:
        return list(csv.DictReader(file))


def read_catalog(path: str) -> dict:
    courses = {}
    for row in read_csv(path):
        course = catalog_course(row)
        existing = courses.get(course['code'])
        # Keep the complete copy when a failed page repeats a code.
        if not existing or (course['description'] and not existing['description']):
            courses[course['code']] = course
    return courses


def parse_program(value: str) -> tuple:
    name, sep, path = value.partition('=')
    if not sep or not name.strip() or not path.strip():
        raise argparse.ArgumentTypeError(f'expected "Name=path.csv", got "{value}"')
    return name.strip(), os.path.expanduser(path.strip())


def main():
    parser = argparse.ArgumentParser(description='Build the course database from CSV files.')
    parser.add_argument('--catalog', default=DEFAULT_CATALOG, help='catalog CSV (all courses)')
    parser.add_argument('--program', action='append', type=parse_program,
                        help='"Name=path.csv" of a program curriculum CSV; repeatable '
                             '(default: the Computer Science major)')
    args = parser.parse_args()
    programs = args.program or [parse_program(value) for value in DEFAULT_PROGRAMS]

    courses = read_catalog(os.path.expanduser(args.catalog))
    requirements = []
    for program, path in programs:
        for row in read_csv(path):
            code = clean_text(row['course_code'])
            courses[code] = {
                'code': code,
                'title': clean_text(row['course_title']),
                'description': clean_text(row['description']),
                'units': clean_text(row['units']),
                'prerequisites': clean_text(row['prerequisites']),
                'catalog_url': clean_text(row['catalog_url']),
            }
            requirements.append((program, code, clean_text(row['curriculum_section'])))

    db = sqlite3.connect(DATABASE_PATH)
    for table in ('ProgramRequirement', 'CoursePrereq', 'Courses'):
        db.execute(f'DROP TABLE IF EXISTS {table}')
    db.executescript(SCHEMA)
    db.executemany(
        'INSERT INTO Courses (courseCode, courseTitle, courseDescription, units, catalogUrl) '
        'VALUES (?, ?, ?, ?, ?)',
        [(c['code'], c['title'], c['description'], c['units'], c['catalog_url'])
         for c in courses.values()],
    )
    db.executemany(
        'INSERT INTO CoursePrereq (courseCode, prereq) VALUES (?, ?)',
        [(c['code'], c['prerequisites']) for c in courses.values() if c['prerequisites']],
    )
    db.executemany(
        'INSERT OR REPLACE INTO ProgramRequirement (program, courseCode, requirement) '
        'VALUES (?, ?, ?)',
        requirements,
    )
    db.commit()
    db.execute('VACUUM')
    db.close()

    shutil.copyfile(DATABASE_PATH, FRONTEND_DB_PATH)
    print(f'Imported {len(courses)} courses and {len(requirements)} program requirements '
          f'from {len(programs)} program(s) into {DATABASE_PATH}')
    print(f'Copied database to {FRONTEND_DB_PATH}')


if __name__ == '__main__':
    main()
