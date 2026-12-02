import { useState, useMemo } from "react";
import Papa from "papaparse";
import csvText from "../data/sdsu_all_courses.csv?raw";

const result = Papa.parse(csvText, {
  header: true,
  skipEmptyLines: "greedy",
  transformHeader: (h) => h.trim(),
});

const allCourses = result.data;

function getDept(code = "") {
  const m = code.match(/^([A-Z][A-Z ]{0,8}?)\s*\d/);
  return m ? m[1].trim() : "Other";
}

const departments = [
  "All",
  ...Array.from(new Set(allCourses.map((c) => getDept(c.course_code)))).sort(),
];

export default function CourseCatalog() {
  const [search, setSearch] = useState("");
  const [dept, setDept] = useState("All");

  const query = search.trim().toLowerCase();

  const filtered = useMemo(() => {
    return allCourses.filter((c) => {
      const text = `${c.course_code} ${c.course_title} ${c.description ?? ""}`.toLowerCase();
      return (!query || text.includes(query)) &&
             (dept === "All" || getDept(c.course_code) === dept);
    });
  }, [query, dept]);

  return (
    <section>
      <div className="page-heading">
        <h1>Course Catalog</h1>
        <p>All {allCourses.length.toLocaleString()} SDSU courses — search by name, code, or description.</p>
      </div>

      <div className="filters">
        <label>
          Search
          <input
            type="search"
            placeholder="e.g. CS 310 or Data Structures"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>

        <label>
          Department
          <select value={dept} onChange={(e) => setDept(e.target.value)}>
            {departments.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </label>

        <button
          type="button"
          className="secondary-button"
          onClick={() => { setSearch(""); setDept("All"); }}
        >
          Clear
        </button>
      </div>

      <p className="result-count" role="status">
        Showing {filtered.length.toLocaleString()} of {allCourses.length.toLocaleString()} courses
      </p>

      {filtered.length === 0 ? (
        <div className="card empty-state">
          <h2>No courses found</h2>
          <p>Try a different search or clear the department filter.</p>
        </div>
      ) : (
        <div className="course-grid">
          {filtered.map((c) => (
            <article className="card" key={c.coid || c.course_code}>
              <div className="course-header">
                <span className="course-code">{c.course_code}</span>
                {c.units && (
                  <span className="badge" style={{ marginLeft: "12px" }}>
                    {c.units} units
                  </span>
                )}
              </div>

              <h2>{c.course_title}</h2>

              <details>
                <summary>
                  Details &amp; prerequisites
                  <span className="sr-only"> for {c.course_code}</span>
                </summary>

                <h3>Description</h3>
                <p>{c.description || "No description available."}</p>

                <h3>Prerequisites</h3>
                <p>{c.prerequisites || "None listed."}</p>

                {c.catalog_url && (
                  <a href={c.catalog_url} target="_blank" rel="noopener noreferrer">
                    View in catalog ↗
                  </a>
                )}
              </details>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
