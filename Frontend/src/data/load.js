import initSqlJs from "sql.js";
import sqlWasmUrl from "sql.js/dist/sql-wasm.wasm?url";
import { initCatalog, initCourses } from "./courses";
import { initSections } from "./sections";

export const SCHEDULE_URL = "/data/schedule-2273.json";
export const DATABASE_URL = "/data/data.db";

const EMPTY = {
  term: { code: "", name: "", start: null, end: null },
  subjects: [],
  courses: [],
};

// Column names are aliased to the CSV's snake_case names that the rest of the
// app uses.
const CATALOG_QUERY = `
  SELECT c.courseCode         AS course_code,
         c.courseTitle        AS course_title,
         c.courseDescription  AS description,
         COALESCE((SELECT group_concat(p.prereq, ' ')
                   FROM CoursePrereq p
                   WHERE p.courseCode = c.courseCode), '') AS prerequisites,
         c.units              AS units,
         c.catalogUrl         AS catalog_url
  FROM Courses c`;

const REQUIREMENTS_QUERY = `
  SELECT program, courseCode AS course_code, requirement
  FROM ProgramRequirement
  ORDER BY rowid`;

function queryAll(db, sql) {
  const statement = db.prepare(sql);
  const rows = [];
  while (statement.step()) rows.push(statement.getAsObject());
  statement.free();
  return rows;
}

// Download the SQLite database and query it in the browser with sql.js.
async function loadCatalog() {
  const [SQL, response] = await Promise.all([
    initSqlJs({ locateFile: () => sqlWasmUrl }),
    fetch(DATABASE_URL),
  ]);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const db = new SQL.Database(new Uint8Array(await response.arrayBuffer()));
  try {
    return {
      courses: queryAll(db, CATALOG_QUERY),
      requirements: queryAll(db, REQUIREMENTS_QUERY),
    };
  } finally {
    db.close();
  }
}

async function loadDataset() {
  const response = await fetch(SCHEDULE_URL);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

// Load the course catalog database and the scraped class schedule. On failure
// of either, the app still runs with whatever loaded, and the errors are
// returned for display.
export async function loadSchedule() {
  const [catalogResult, datasetResult] = await Promise.allSettled([
    loadCatalog(),
    loadDataset(),
  ]);

  let catalogError = null;
  if (catalogResult.status === "fulfilled") {
    initCatalog(catalogResult.value);
  } else {
    console.error("Could not load course database:", catalogResult.reason);
    catalogError = catalogResult.reason;
    initCatalog({ courses: [], requirements: [] });
  }

  let error = null;
  let dataset = EMPTY;
  if (datasetResult.status === "fulfilled") {
    dataset = datasetResult.value;
  } else {
    console.error("Could not load class schedule:", datasetResult.reason);
    error = datasetResult.reason;
  }

  initCourses(dataset);
  initSections(dataset);
  return { error, catalogError };
}
