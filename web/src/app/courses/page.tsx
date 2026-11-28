import type { Metadata } from "next";
import Link from "next/link";
import { courseQueryString, parseCourseQuery } from "@/lib/params";
import { catalogueReady, listCourses, listFaculties, listSubjects } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Courses" };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function Courses({ searchParams }: { searchParams: SP }) {
  const q = parseCourseQuery(await searchParams);
  if (!(await catalogueReady())) {
    return (
      <>
        <h1>Courses</h1>
        <p className="notice" role="status">
          The catalogue has not been loaded yet.
        </p>
      </>
    );
  }
  const [result, faculties, subjects] = await Promise.all([
    listCourses(q),
    listFaculties(),
    listSubjects(q.faculty),
  ]);
  const pages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const sortValue = q.sort ?? (q.q ? "relevance" : "code");
  return (
    <>
      <h1>Courses</h1>
      <form method="get" role="search" className="filters" aria-label="Filter courses">
        <label className="search">
          Search
          <input name="q" type="search" defaultValue={q.q ?? ""} placeholder="Code, title or keyword" />
        </label>
        <label>
          Faculty
          <select name="faculty" defaultValue={q.faculty ?? ""}>
            <option value="">All faculties</option>
            {faculties.map((f) => (
              <option key={f.code} value={f.code}>
                {f.code} {f.name ?? ""}
              </option>
            ))}
          </select>
        </label>
        <label>
          Subject
          <select name="subject" defaultValue={q.subject ?? ""}>
            <option value="">All subjects</option>
            {subjects.map((s) => (
              <option key={`${s.faculty}${s.code}`} value={s.code}>
                {s.code}
              </option>
            ))}
          </select>
        </label>
        <label>
          Level
          <select name="level" defaultValue={q.level ?? ""}>
            <option value="">Any level</option>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((l) => (
              <option key={l} value={l}>
                {l}000
              </option>
            ))}
          </select>
        </label>
        <label>
          Credits
          <select name="credits" defaultValue={q.credits ?? ""}>
            <option value="">Any credits</option>
            {["0.00", "1.50", "3.00", "4.50", "6.00", "9.00", "12.00"].map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label>
          Sort
          <select name="sort" defaultValue={sortValue}>
            <option value="code">Course code</option>
            <option value="title">Title</option>
            <option value="credits">Credits</option>
            {q.q && <option value="relevance">Relevance</option>}
          </select>
        </label>
        <button type="submit">Apply</button>
        <Link className="btn secondary" href="/courses">
          Clear
        </Link>
      </form>
      <p role="status" aria-live="polite">
        {result.total.toLocaleString()} {result.total === 1 ? "course" : "courses"}
        {result.total > 0 && ` (page ${result.page} of ${pages})`}
      </p>
      {result.items.length === 0 ? (
        <p>No courses match. Try fewer filters or a different keyword.</p>
      ) : (
        <table className="courses">
          <thead>
            <tr>
              <th scope="col">Code</th>
              <th scope="col">Title</th>
              <th scope="col">Credits</th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((c) => (
              <tr key={c.id}>
                <td className="code">{c.id}</td>
                <td>
                  <Link href={`/courses/${c.slug}`}>{c.title}</Link>
                </td>
                <td>{c.credits ?? "unknown"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {pages > 1 && (
        <nav className="pager" aria-label="Pagination">
          {result.page > 1 && (
            <Link className="btn secondary" href={`/courses${courseQueryString(q, { page: result.page - 1 })}`}>
              Previous
            </Link>
          )}
          <span>
            Page {result.page} of {pages}
          </span>
          {result.page < pages && (
            <Link className="btn secondary" href={`/courses${courseQueryString(q, { page: result.page + 1 })}`}>
              Next
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
