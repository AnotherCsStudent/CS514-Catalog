// Every SDSU course: the course catalog from the SQLite database
// (public/data/data.db, built by Backend/src/csv_to_db.py: descriptions,
// prerequisite text, catalog links, degree program requirements), merged with
// the courses in the scraped class schedule (this term's titles and units).
// See data/load.js.

// "Major > Upper Division Major Electives > A. Computer Systems" -> "Electives: A. Computer Systems"
function requirementGroup(section = "") {
  if (section === "Preparation for the Major") return "Major Prerequisites";
  const parts = section.split(">").map((part) => part.trim());
  if (parts.length > 1) return `Electives: ${parts[parts.length - 1]}`;
  if (section === "Major") return "Major Core";
  return section || "Other";
}

const groupOrder = ["Major Prerequisites", "Major Core"];

const sortGroups = (groups) => [
  ...groupOrder.filter((group) => groups.includes(group)),
  ...groups
    .filter((group) => !groupOrder.includes(group))
    .sort((a, b) => a.localeCompare(b)),
];

function parseUnits(units = "") {
  const [min, max] = String(units).split("-").map(Number);
  return { unitsMin: min || 0, unitsMax: max || min || 0 };
}

function formatUnits(min, max) {
  const trim = (n) => String(Number(n.toFixed(1)));
  return min === max ? trim(min) : `${trim(min)}-${trim(max)}`;
}

export const LEVELS = {
  lower: "Lower division (100–299)",
  upper: "Upper division (300–499)",
  500: "500-level",
  grad: "Graduate (600+)",
};

const courseNumber = (code) => parseInt(code.replace(/^\D+/, ""), 10);

function courseLevel(code) {
  const number = courseNumber(code);
  if (number < 300) return "lower";
  if (number < 500) return "upper";
  if (number < 600) return "500";
  return "grad";
}

// "CIV E 160" -> "CIV E"
const subjectOf = (code) => code.replace(/\s*\d.*$/, "");

// Codes compared without spaces, so "cs210" and "CIVE160" find "CS 210" and "CIV E 160".
const compact = (text) => text.replace(/\s+/g, "").toUpperCase();

export const requirementKey = ({ program, group }) => `${program}: ${group}`;

export const subjectLabel = (subject) =>
  subject.name ? `${subject.name} (${subject.code})` : subject.code;

// Filled by initCatalog() and initCourses() before the app renders.
let catalog = {};
let requirementsByCode = {};
let codeByCompact = {};
// Degree programs we have requirement lists for: [{ name, groups }].
export let programs = [];
// Every course in the catalog or the schedule.
export let courses = [];
export let courseByCode = {};
// Courses with sections this term.
export let offeredCourses = [];
// [{ code, name, offered }], sorted by name. name is "" when unknown.
export let subjects = [];

function toCourse(code, entry, scraped, subjectNames) {
  const subject = scraped?.subject ?? subjectOf(code);
  const units = scraped
    ? { unitsMin: scraped.unitsMin, unitsMax: scraped.unitsMax }
    : parseUnits(entry.units);
  const title = scraped?.title || entry?.course_title || "";
  const subjectName = subjectNames[subject] ?? subject;
  return {
    course_code: code,
    // The schedule's title names this term's topic for topics courses.
    course_title: title,
    // The catalog's text adds GE designations, notes and when it's offered.
    description: entry?.description || scraped?.description || "",
    // null when we have no catalog entry (a page the catalog scraper could
    // not read has a title only), "" when the catalog lists none.
    prerequisites: entry?.description ? entry.prerequisites : null,
    catalog_url: entry?.catalog_url ?? "",
    units: scraped || entry?.units ? formatUnits(units.unitsMin, units.unitsMax) : "",
    ...units,
    subject,
    subjectName,
    career: scraped?.career ?? "",
    components: scraped?.components ?? "",
    requirements: requirementsByCode[code] ?? [],
    level: courseLevel(code),
    offered: Boolean(scraped),
    searchText: `${code} ${compact(code)} ${title} ${subjectName}`.toLowerCase(),
  };
}

// data: { courses, requirements } rows queried from the database, with the
// CSV's snake_case column names (see data/load.js).
export function initCatalog(data) {
  catalog = Object.fromEntries(data.courses.map((row) => [row.course_code, row]));

  requirementsByCode = {};
  const groupsByProgram = new Map();
  for (const row of data.requirements) {
    const group = requirementGroup(row.requirement);
    (requirementsByCode[row.course_code] ??= []).push({
      program: row.program,
      group,
    });
    if (!groupsByProgram.has(row.program)) groupsByProgram.set(row.program, new Set());
    groupsByProgram.get(row.program).add(group);
  }
  programs = [...groupsByProgram].map(([name, groups]) => ({
    name,
    groups: sortGroups([...groups]),
  }));
}

export function initCourses(dataset) {
  const subjectNames = Object.fromEntries(
    dataset.subjects.map((subject) => [subject.code, subject.name])
  );
  const scheduled = new Map(dataset.courses.map((course) => [course.code, course]));
  const codes = new Set([...Object.keys(catalog), ...scheduled.keys()]);

  courses = [...codes]
    .map((code) => toCourse(code, catalog[code], scheduled.get(code), subjectNames))
    .sort(
      (a, b) =>
        a.subject.localeCompare(b.subject) ||
        courseNumber(a.course_code) - courseNumber(b.course_code) ||
        a.course_code.localeCompare(b.course_code)
    );
  courseByCode = Object.fromEntries(
    courses.map((course) => [course.course_code, course])
  );
  codeByCompact = Object.fromEntries(
    courses.map((course) => [compact(course.course_code), course.course_code])
  );
  offeredCourses = courses.filter((course) => course.offered);

  const offeredSubjects = new Set(offeredCourses.map((course) => course.subject));
  subjects = [...new Set(courses.map((course) => course.subject))]
    .map((code) => ({
      code,
      name: subjectNames[code] ?? "",
      offered: offeredSubjects.has(code),
    }))
    .sort((a, b) => (a.name || a.code).localeCompare(b.name || b.code));
}

// The catalog's spelling of a typed course code, e.g. "cive160" -> "CIV E 160".
export const findCourseCode = (text) => codeByCompact[compact(text)] ?? null;

// query: trimmed, lower case.
export function matchesQuery(course, query, { description = false } = {}) {
  if (!query) return true;
  return (
    course.searchText.includes(query) ||
    (description && course.description.toLowerCase().includes(query))
  );
}
