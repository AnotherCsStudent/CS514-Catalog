import { team } from "../data/team";

export default function About() {
  return (
    <section className="text-page">
      <h1>About the Project</h1>

      <div className="card">
        <h2>Who we are</h2>
        <p>
          We’re a team of five SDSU students who built Course Planner to make it
          easier to figure out which classes to take and how they fit into a
          schedule. We brought course descriptions, prerequisites, and major
          requirements together so students can use the catalog and plan their
          semester in one place.
        </p>

        <h3>Our mission</h3>
        <p>
          Our goal is to help SDSU students answer a question that comes up
          every semester: “Based on what I’ve already taken, what should I take
          next?”
        </p>
      </div>

      <div className="card">
        <h2>The problem we set out to solve</h2>
        <p>
          Finding a course is only one step in planning a semester. A student
          might find a class that counts toward a major requirement, then
          realize it has a prerequisite they still need to take. With Course
          Planner, students can start with a requirement, explore the courses
          that count toward it, and check the prerequisites before adding a
          class to their schedule.
        </p>
      </div>

      <div className="card">
        <h2>Value for students</h2>
        <ul>
          <li>
            <strong>Find a course.</strong> Search by course number or filter
            by curriculum section to see which classes count toward a
            requirement.
          </li>
          <li>
            <strong>Check prerequisites.</strong> Open a course’s details to
            read its description and see which classes to take first.
          </li>
          <li>
            <strong>Plan a semester.</strong> Build schedules and compare
            options before deciding which classes to take.
          </li>
          <li>
            <strong>Keep track of progress.</strong> Sign in to save your
            schedules and keep track of the courses you’ve completed.
          </li>
        </ul>
      </div>

      <h2>Team members</h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))",
          gap: "1rem",
        }}
      >
        {team.map((member) => (
          <div
            key={member.name}
            style={{
              margin: 0,
              padding: "1rem",
              border: "1px solid #30303a",
              borderRadius: "12px",
              backgroundColor: "#18181f",
            }}
          >
            <strong>{member.name}</strong>
            <div style={{ marginTop: "0.25rem", color: "#aaaab5" }}>
              {member.role}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}