import { useState } from "react";
import { Link } from "react-router-dom";
import { courseByCode, courses, findCourseCode, programs } from "../data/courses";
import { usePlanner } from "../state/PlannerContext";
import { canTake } from "../lib/prereqs";

// For codes that aren't in the catalog, e.g. transfer courses.
const normalizeCode = (text) =>
  text.trim().toUpperCase().replace(/\s+/g, " ").replace(/^([A-Z ]+?)\s?(\d)/, "$1 $2");

const byCode = (a, b) => a.localeCompare(b, undefined, { numeric: true });

function ProgramChecklist({ program }) {
  const { dispatch, completed, eligibility } = usePlanner();
  const programCourses = courses.filter((course) =>
    course.requirements.some((req) => req.program === program.name)
  );
  // Only courses with structured prerequisites can be checked.
  const available = programCourses.filter((course) => {
    const { status } = eligibility(course.course_code);
    return !completed.has(course.course_code) && canTake(status);
  });
  const browse = `/?eligible=1&hideDone=1&req=${encodeURIComponent(program.name)}`;

  return (
    <>
      <div className="card">
        <div className="card-head">
          <h3>Courses you can take next</h3>
          <Link to={browse} className="button button-primary button-sm">
            Browse sections
          </Link>
        </div>
        <p className="chip-list">
          {available.map((course) => (
            <span key={course.course_code} className="chip static">
              {course.course_code}
            </span>
          ))}
        </p>
      </div>

      <div className="progress-groups">
        {program.groups.map((group) => {
          const groupCourses = programCourses.filter((course) =>
            course.requirements.some(
              (req) => req.program === program.name && req.group === group
            )
          );
          const done = groupCourses.filter((course) =>
            completed.has(course.course_code)
          ).length;
          return (
            <fieldset key={group} className="card progress-group">
              <legend>
                {group}
                <span className="muted small">
                  {" "}
                  {done}/{groupCourses.length}
                </span>
              </legend>
              {groupCourses.map((course) => (
                <label key={course.course_code} className="check">
                  <input
                    type="checkbox"
                    checked={completed.has(course.course_code)}
                    onChange={() =>
                      dispatch({ type: "toggleCompleted", code: course.course_code })
                    }
                  />
                  <span>
                    <strong>{course.course_code}</strong>{" "}
                    <span className="muted">{course.course_title}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          );
        })}
      </div>
    </>
  );
}

export default function Progress() {
  const { state, dispatch } = usePlanner();
  const [code, setCode] = useState("");
  const [programName, setProgramName] = useState(programs[0]?.name ?? "");
  const program = programs.find((entry) => entry.name === programName);

  const completedCodes = [...state.completed].sort(byCode);
  const unitsDone = state.completed.reduce(
    (sum, done) => sum + (courseByCode[done]?.unitsMin ?? 0),
    0
  );

  function addCompleted(event) {
    event.preventDefault();
    const resolved = findCourseCode(code) ?? normalizeCode(code);
    if (resolved) dispatch({ type: "addCompleted", code: resolved });
    setCode("");
  }

  return (
    <section>
      <div className="page-heading">
        <h1>My courses</h1>
        <p className="lede">
          Add the courses you’ve completed, in any subject. The planner uses
          them to check prerequisites, flag courses you’ve already taken, and
          track major requirements.
        </p>
      </div>

      <dl className="stats">
        <div className="stat">
          <dt>Completed courses</dt>
          <dd>{state.completed.length}</dd>
        </div>
        <div className="stat">
          <dt>Units completed</dt>
          <dd>{unitsDone}</dd>
        </div>
      </dl>

      <div className="card">
        <h2>Completed courses</h2>
        <p className="muted small">
          Type a course code or title and pick it from the list, e.g. MATH 150
          or Introductory Psychology. Codes not in the catalog, such as
          transfer courses, are added as typed.
        </p>
        <form className="inline-form" onSubmit={addCompleted}>
          <input
            aria-label="Course code"
            list="all-course-codes"
            placeholder="e.g. MATH 150"
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
          <button type="submit" className="button button-secondary">
            Add
          </button>
          <datalist id="all-course-codes">
            {courses.map((course) => (
              <option key={course.course_code} value={course.course_code}>
                {course.course_title}
              </option>
            ))}
          </datalist>
        </form>
        {completedCodes.length > 0 ? (
          <p className="chip-list">
            {completedCodes.map((done) => (
              <button
                key={done}
                type="button"
                className="chip removable"
                aria-label={`Remove ${done}`}
                onClick={() => dispatch({ type: "toggleCompleted", code: done })}
              >
                {done}
                {courseByCode[done] && ` · ${courseByCode[done].course_title}`} ×
              </button>
            ))}
          </p>
        ) : (
          <p className="muted small">No completed courses yet.</p>
        )}
      </div>

      {program && (
        <>
          <div className="card-head section-head">
            <h2>{program.name} requirements</h2>
            {programs.length > 1 && (
              <label>
                <span className="sr-only">Program</span>
                <select
                  value={programName}
                  onChange={(event) => setProgramName(event.target.value)}
                >
                  {programs.map((entry) => (
                    <option key={entry.name} value={entry.name}>
                      {entry.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <p className="muted small">
            {programs.length === 1 &&
              "This is the only program we have requirement lists for so far. "}
            Check off courses as you complete them. Prerequisites are checked
            automatically for these courses; for other courses, read the
            catalog text on each course.
          </p>
          <ProgramChecklist program={program} />
        </>
      )}
    </section>
  );
}
