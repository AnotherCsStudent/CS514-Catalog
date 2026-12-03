import { subjectLabel } from "../data/courses";

// options: [{ code, name }] from data/courses.js `subjects`.
export default function SubjectSelect({ value, onChange, options }) {
  return (
    <label>
      <span className="sr-only">Subject</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">All subjects ({options.length})</option>
        {options.map((subject) => (
          <option key={subject.code} value={subject.code}>
            {subjectLabel(subject)}
          </option>
        ))}
      </select>
    </label>
  );
}
