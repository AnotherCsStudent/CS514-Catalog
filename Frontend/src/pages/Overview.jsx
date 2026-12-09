import { Link } from "react-router-dom";

export default function Overview() {
  return (
    <section className="text-page">
      <h1>Overview & Instructions</h1>

      <div className="card">
        <h2>Start here</h2>
        <p>
          Course Planner helps SDSU students find courses and build a weekly
          schedule. If you’re planning for next semester, start with{" "}
          <Link to="/">Find Courses</Link> to see what’s being offered. If
          you’re looking ahead or want to read about a specific class, open{" "}
          <Link to="/catalog">All Courses</Link> to browse the full catalog.
        </p>
        <p>
          Students in any major can build schedules and track completed
          courses. Computer Science students can also use the major
          requirements checklist to see how their coursework fits into the
          major.
        </p>
      </div>

      <div className="card">
        <h2>How to plan your semester</h2>

        <ol>
          <li>
            <p>
              <strong>Add the courses you’ve completed.</strong> Sign in on
              the <Link to="/account">Account</Link> page to keep your
              schedules and progress under your own account. Then open{" "}
              <Link to="/progress">My Courses</Link> and add completed courses
              by code or title. If you’re a Computer Science major, you can
              also check courses off your major requirements list.
            </p>
          </li>

          <li>
            <p>
              <strong>Find classes that fit your plan.</strong> On{" "}
              <Link to="/">Find Courses</Link>, search by course code, title,
              or subject. Narrow the results by subject, level, or major
              requirement. Use “Only courses I can take” to filter using your
              completed coursework. Open “Time & day filters” if you need
              classes on certain days, within a time range, in a particular
              format, or with open seats.
            </p>
          </li>

          <li>
            <p>
              <strong>Check the details and add a course.</strong> Open
              “Details, prerequisites & sections” to read the prerequisites
              and review the available class options. Some options include
              more than one meeting, such as a lecture and its lab. Select
              “Add to schedule” when you’re ready.
            </p>
          </li>

          <li>
            <p>
              <strong>Check your week for time conflicts.</strong> Open{" "}
              <Link to="/schedule">My Schedule</Link> to see your classes on
              the weekly calendar. You can choose sections yourself or use
              “Auto-arrange sections” to look for a combination that fits
              without overlapping meetings.
            </p>
          </li>

          <li>
            <p>
              <strong>Compare your options.</strong> Use “New” to start
              another schedule or “Duplicate” to try a change while keeping
              your original plan. Open <Link to="/compare">Compare</Link> to
              see the differences before deciding which schedule you prefer.
            </p>
          </li>

          <li>
            <p>
              <strong>Export or share your schedule.</strong> Download an
              .ics file to add your class meetings to a calendar app, copy a
              share link, or print your schedule.
            </p>
          </li>
        </ol>
      </div>

      <div className="card">
        <h2>What to check before registering</h2>

        <p>
          <strong>Class details and open seats.</strong> Meeting times,
          rooms, instructors, and seat counts come from SDSU’s public class
          search. The planner updates when we refresh that data, and seats
          can fill between updates. Confirm your sections and their
          availability in my.SDSU before registering.
        </p>

        <p>
          <strong>Prerequisites.</strong> The planner checks completed
          coursework for courses in the Computer Science major based on our
          reading of the catalog. For other courses, review the prerequisite
          text in the course details. You’ll also need to verify any minimum
          grade, GPA, instructor consent, or graduate standing requirement
          yourself.
        </p>

        <p>
          <strong>Catalog and major requirements.</strong> A few courses show
          only a title because their catalog details were unavailable. Check
          the official SDSU catalog for those descriptions and prerequisites.
          The major checklist currently covers Computer Science only. Use the
          official catalog to confirm your full graduation requirements.
        </p>
      </div>
    </section>
  );
}