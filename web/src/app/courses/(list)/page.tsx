import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { CourseRow } from "@/components/CourseRow";
import { EmptyState } from "@/components/EmptyState";
import { FilterSheet } from "@/components/FilterSheet";
import { Pagination } from "@/components/Pagination";
import { courseQueryString, parseCourseQuery } from "@/lib/params";
import { catalogueReady, listCourses, listFaculties, listSubjects } from "@/lib/queries";
import type { CourseQuery, Facet, SubjectFacet } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Courses" };

type SP = Promise<Record<string, string | string[] | undefined>>;

function FilterFields({ q, faculties, subjects, idp }: { q: CourseQuery; faculties: Facet[]; subjects: SubjectFacet[]; idp: string }) {
  return (
    <form method="get" className="filter-form" role="search" aria-label="Filter courses">
      <label className="field">
        Search
        <input name="q" type="search" defaultValue={q.q ?? ""} placeholder="Code, title or keyword" />
      </label>
      <label className="field">
        Faculty
        <select name="faculty" defaultValue={q.faculty ?? ""}>
          <option value="">All faculties</option>
          {faculties.map((f) => (
            <option key={f.code} value={f.code}>
              {f.code} {f.name ?? ""} ({f.courseCount})
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        Subject
        <select name="subject" defaultValue={q.subject ?? ""}>
          <option value="">All subjects</option>
          {subjects.map((s) => (
            <option key={`${idp}${s.faculty}${s.code}`} value={s.code}>
              {s.code}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        Level
        <select name="level" defaultValue={q.level ?? ""}>
          <option value="">Any level</option>
          {[1, 2, 3, 4].map((l) => (
            <option key={l} value={l}>
              {l}000
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        Credits
        <select name="credits" defaultValue={q.credits ?? ""}>
          <option value="">Any credits</option>
          {["3.00", "6.00", "9.00", "1.50", "0.00", "12.00"].map((c) => (
            <option key={c} value={c}>
              {Number(c)}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        Sort
        <select name="sort" defaultValue={q.sort ?? (q.q ? "relevance" : "code")}>
          <option value="code">Course code</option>
          <option value="title">Title</option>
          <option value="credits">Credits</option>
          {q.q && <option value="relevance">Relevance</option>}
        </select>
      </label>
      <div style={{ display: "flex", gap: 8 }}>
        <button className="btn" type="submit">
          Apply
        </button>
        <Link className="btn secondary" href="/courses">
          Reset
        </Link>
      </div>
    </form>
  );
}

export default async function Courses({ searchParams }: { searchParams: SP }) {
  const q = parseCourseQuery(await searchParams);
  if (!(await catalogueReady())) {
    return (
      <>
        <Breadcrumb items={[{ label: "Courses" }]} />
        <div className="callout warn" role="status">
          <h2>The catalogue isn&apos;t loaded yet.</h2>
          <p>This copy of YorkU Navigator has no course data. If you&apos;re running it yourself, load the catalogue and refresh.</p>
        </div>
      </>
    );
  }
  const [result, faculties, subjects] = await Promise.all([listCourses(q), listFaculties(), listSubjects(q.faculty)]);
  const pages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const from = result.total ? (result.page - 1) * result.pageSize + 1 : 0;
  const to = Math.min(result.total, result.page * result.pageSize);
  const active: { label: string; href: string }[] = [];
  if (q.q) active.push({ label: `“${q.q}”`, href: courseQueryString(q, { q: undefined, page: 1 }) });
  if (q.faculty) active.push({ label: q.faculty, href: courseQueryString(q, { faculty: undefined, subject: undefined, page: 1 }) });
  if (q.subject) active.push({ label: q.subject, href: courseQueryString(q, { subject: undefined, page: 1 }) });
  if (q.level) active.push({ label: `${q.level}000 level`, href: courseQueryString(q, { level: undefined, page: 1 }) });
  if (q.credits) active.push({ label: `${Number(q.credits)} credits`, href: courseQueryString(q, { credits: undefined, page: 1 }) });
  return (
    <>
      <Breadcrumb items={[{ label: "Courses" }]} />
      <h1>Courses</h1>
      <div className="dir-layout">
        <aside className="sidebar" aria-label="Filters">
          <FilterFields q={q} faculties={faculties} subjects={subjects} idp="s" />
        </aside>
        <section aria-labelledby="results-h">
          <h2 id="results-h" className="sr-only">
            Results
          </h2>
          <div className="toolbar">
            <FilterSheet count={active.length}>
              <FilterFields q={q} faculties={faculties} subjects={subjects} idp="m" />
            </FilterSheet>
            <p className="muted grow" style={{ margin: 0 }} role="status" aria-live="polite">
              {result.total.toLocaleString()} {result.total === 1 ? "course" : "courses"}
              {result.total > 0 && ` · showing ${from.toLocaleString()} to ${to.toLocaleString()}`}
            </p>
          </div>
          {active.length > 0 && (
            <div className="chips-row" aria-label="Active filters">
              {active.map((a) => (
                <Link key={a.label} className="chip removable" href={`/courses${a.href}`} aria-label={`Remove filter ${a.label}`}>
                  {a.label} ✕
                </Link>
              ))}
            </div>
          )}
          {result.items.length === 0 ? (
            <EmptyState
              title="No courses match these filters."
              actions={
                <Link className="btn" href="/courses">
                  Clear filters
                </Link>
              }
            >
              Try removing a filter or checking the spelling of the code.
            </EmptyState>
          ) : (
            <ul className="course-list">
              {result.items.map((c) => (
                <CourseRow key={c.id} c={c} />
              ))}
            </ul>
          )}
          <Pagination page={result.page} pages={pages} href={(p) => `/courses${courseQueryString(q, { page: p })}`} />
        </section>
      </div>
    </>
  );
}
