import { team } from "../data/team";

const blogPosts = {
  Rafael: `Our project is a site that helps SDSU students look through the course catalog for their major and see which classes they need to take. What makes our approach unique is that we bring course information, prerequisites, and curriculum sections together in one searchable layout. Students can look up a specific class by its course number or filter by curriculum section if they want to see which classes count toward a certain requirement.

My role in the project was working on the frontend. I set up the navigation between the home page, course catalog, course details, and schedule planner. I also worked on the course search, curriculum filters, and how class information is displayed. For example, if a student finds a class they want to take, they can open its details to check the prerequisites and then go to the planner to work on their schedule.

I also added user accounts to the frontend using Netlify Identity, including the option to sign in with Google. One issue I worked on was that a student’s schedule would still show up in the planner after they signed out. I updated the planner so each account keeps track of its own schedules and completed courses. That way, if two students use the site on the same computer, each one sees their own progress when they sign in.`,

  Gian: `This project is catered to SDSU students with a friendly and easy to use interface that brings curriculum requirements and class offerings together in an easy way for students to build their own schedules with ease whilst avoiding very common problems like schedule conflicts. Our project is unique because unlike other projects similar to ours, ours focuses on the full workload all in one application. It is tailored for students’ programs and offers them features such as connecting course requirements, class availability, and exporting the schedule all in one.

Common problems such as time conflicts and prerequisite issues are mitigated while our application helps students create practical schedules. And again, what makes this project unique from others is that students can export their schedules from the browser. This makes reference and use much easier than other organization applications that require you to sign in every time just to view your classes.

While other tools may provide just the course listings, our tool also features a “compare two schedules” option that allows students to have a side by side contrast of two different schedules to allow them to make the most informed decisions. So by tailoring all these features into one application, it helps students plan more conveniently and just provides students with a better quality of life when it comes to course planning.`,

  Bradley: `When planning out your semester, San Diego State’s existing implementation of the class catalog system is inadequate. The interactions with the classes are slow enough that it is impossible to think outside the bounds of what your next query is, and focus fully on planning out your next semester.

We are able to achieve this with the use of optimized queries using SQL databases. For our project we are using an SQLite database with scraped data from the actual SDSU catalog. Using SQLite means that the database is light and doesn’t even have to live away from the backend of our website.

This project is also important to me because it comes full circle on my Computer Science education. SDSU taught me how to program from the ground up, to the point where I can now work with a team of people on a significant project that addresses one of my issues with the university's suite of tools.`,

  Ajay: `The SDSU Course Catalog is a student-built website that makes it easier to explore SDSU's course offerings. It brings every course from the official university catalog into one place, so students can find what they need without digging through the official site.

Students can search for classes by course code, title, or topic, and get faster, more accurate results than the official catalog gives. When registration opens and time matters, students can quickly look up courses, compare options, and plan their schedule without wasting time.

The site started with just the Computer Science courses and now covers the full SDSU catalog. It gives every student a simpler way to browse and discover classes across all departments.`,

  Mateo: `Our project is a student-built SDSU course catalog platform that makes finding class information faster and easier. Students can search for courses by code, title, or topic and quickly view descriptions, prerequisites, and major requirements in one place.

My role focuses on organizing the project’s data and helping with other areas when needed. We store course information in a SQL database, which keeps the data organized and allows the website to return search results efficiently. Accurate data is important because students rely on the platform when planning their schedules and checking which classes they need.

This project gives SDSU students a simpler way to understand their degree requirements and choose future classes. It has also helped me apply what I have learned about databases, data organization, and web development while working with a team to solve a real problem.`,
};

export default function Blog() {
  return (
    <section className="text-page">
      <h1>Team Blog</h1>

      <p>
        Each team member describes the project, its purpose, and what makes it
        unique.
      </p>

      {team.map((member) => {
        const post = blogPosts[member.name]?.trim();

        return (
          <article className="card" key={member.name}>
            <h2>
              {member.name} - {member.role}
            </h2>

            {post ? (
              post.split(/\n\s*\n/).map((paragraph, index) => (
                <p
                  key={index}
                  style={{ margin: index === 0 ? 0 : "1em 0 0" }}
                >
                  {paragraph}
                </p>
              ))
            ) : (
              <p className="placeholder">{member.name}’s paragraph</p>
            )}
          </article>
        );
      })}
    </section>
  );
}