import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { LEVELS, courses, matchesQuery, subjects } from "../data/courses";
import { TERM } from "../data/sections";
import { prerequisiteText } from "../lib/prereqs";
import SubjectSelect from "../components/SubjectSelect";

const PAGE_SIZE = 40;

function CatalogCard({ course }) {
  const code = course.course_code;
  return (
    <article className="course-card">
      <div className="course-card-main">
        <div className="course-card-top">
          <span className="course-code">{code}</span>
          {course.units && (
            <span className="badge">
              {course.units} {course.units === "1" ? "unit" : "units"}
            </span>
          )}
          {TERM.name &&
            (course.offered ? (
              <span className="badge badge-met">Offered {TERM.name}</span>
            ) : (
              <span className="badge">Not offered {TERM.name}</span>
            ))}
        </div>
        <h2>{course.course_title}</h2>
        <p className="muted small">
          {course.subjectName}
          {course.requirements.map(
            (req) => ` · ${req.program} (${req.group})`
          )}
        </p>
      </div>

      {course.offered && (
        <div className="course-card-actions">
          <Link
            to={`/?q=${encodeURIComponent(code)}`}
            className="button button-secondary button-sm"
          >
            See sections
          </Link>
        </div>
      )}

      <details className="course-details">
        <summary>
          Description &amp; prerequisites
          <span className="sr-only"> for {code}</span>
        </summary>
        <div className="course-details-body">
          <h3>Description</h3>
          <p>{course.description || "No description available."}</p>
          <h3>Prerequisites</h3>
          <p>{prerequisiteText(course)}</p>
          {course.catalog_url && (
            <a href={course.catalog_url} target="_blank" rel="noopener noreferrer">
              View catalog entry ↗
            </a>
          )}
        </div>
      </details>
    </article>
  );
}

export default function CourseCatalog() {
  const [params, setParams] = useSearchParams();
  // Paging restarts whenever the filters change.
  const [paging, setPaging] = useState({ filters: "", count: PAGE_SIZE });

  const filters = {
    q: params.get("q") ?? "",
    subject: params.get("subject") ?? "",
    level: params.get("level") ?? "",
    offered: params.has("offered"),
  };
  const filterKey = JSON.stringify(filters);
  const shown = paging.filters === filterKey ? paging.count : PAGE_SIZE;

  function set(key, value) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value === "" || value === false) next.delete(key);
        else next.set(key, value === true ? "1" : value);
        return next;
      },
      { replace: true }
    );
  }

  const query = filters.q.trim().toLowerCase();
  const results = courses.filter(
    (course) =>
      matchesQuery(course, query, { description: true }) &&
      (!filters.subject || course.subject === filters.subject) &&
      (!filters.level || course.level === filters.level) &&
      (!filters.offered || course.offered)
  );

  return (
    <section>
      <div className="page-heading">
        <h1>All courses</h1>
        <p className="lede">
          Every course in the SDSU catalog: {courses.length.toLocaleString()}{" "}
          courses in {subjects.length} subjects, including those not offered
          this term. Search by code, title, subject or description.
        </p>
      </div>

      <div className="filters">
        <div className="filter-row">
          <label className="search-field">
            <span className="sr-only">Search the catalog</span>
            <input
              type="search"
              placeholder="e.g. ACCTG 201, Marine Biology or “service learning”"
              value={filters.q}
              onChange={(event) => set("q", event.target.value)}
            />
          </label>

          <SubjectSelect
            value={filters.subject}
            onChange={(value) => set("subject", value)}
            options={subjects}
          />

          <label>
            <span className="sr-only">Level</span>
            <select
              value={filters.level}
              onChange={(event) => set("level", event.target.value)}
            >
              <option value="">All levels</option>
              {Object.entries(LEVELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="filter-row filter-toggles">
          {TERM.name && (
            <label className="check">
              <input
                type="checkbox"
                checked={filters.offered}
                onChange={(event) => set("offered", event.target.checked)}
              />
              Only courses offered in {TERM.name}
            </label>
          )}
          {[...params.keys()].length > 0 && (
            <button
              type="button"
              className="button button-ghost button-sm"
              onClick={() => setParams({}, { replace: true })}
            >
              Clear all
            </button>
          )}
        </div>
      </div>

      <p className="result-count" role="status">
        Showing {results.length.toLocaleString()} of{" "}
        {courses.length.toLocaleString()} courses
      </p>

      {results.length === 0 ? (
        <div className="card empty-state">
          <h2>No courses found</h2>
          <p>Try a different search or clear your filters.</p>
        </div>
      ) : (
        <>
          <div className="course-list">
            {results.slice(0, shown).map((course) => (
              <CatalogCard key={course.course_code} course={course} />
            ))}
          </div>
          {results.length > shown && (
            <button
              type="button"
              className="button button-secondary show-more"
              onClick={() =>
                setPaging({ filters: filterKey, count: shown + PAGE_SIZE })
              }
            >
              Show more ({(results.length - shown).toLocaleString()} remaining)
            </button>
          )}
        </>
      )}
    </section>
  );
}
