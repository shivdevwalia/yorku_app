export default function Loading() {
  return (
    <div aria-busy="true">
      <span className="sr-only">Loading courses</span>
      <div className="skel" style={{ height: 40, width: 200, marginBottom: 24 }} />
      <ul className="course-list" aria-hidden="true">
        {Array.from({ length: 8 }).map((_, i) => (
          <li key={i} style={{ padding: 16, borderBottom: "1px solid var(--border)" }}>
            <div className="skel" style={{ height: 16, width: 80, marginBottom: 8 }} />
            <div className="skel" style={{ height: 16, width: "60%", marginBottom: 8 }} />
            <div className="skel" style={{ height: 12, width: "35%" }} />
          </li>
        ))}
      </ul>
    </div>
  );
}
