import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { EmptyState } from "@/components/EmptyState";
import { StatusBadge } from "@/components/StatusBadge";
import { catalogueReady, getCourse } from "@/lib/queries";
import { slugToId, type CourseDetail, type ParseStatus } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Compare courses" };

function overall(c: CourseDetail): ParseStatus | null {
  const s = [...new Set(c.requirements.map((r) => r.parseStatus))];
  if (!s.length) return null;
  return s.every((x) => x === "structured") ? "structured" : s.every((x) => x === "unparsed") ? "unparsed" : "partial";
}

export default async function Compare({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  if (!(await catalogueReady()))
    return (
      <div className="callout warn" role="status">
        <h2>The catalogue isn&apos;t loaded yet.</h2>
        <p>Load the catalogue and refresh.</p>
      </div>
    );
  const raw = ((await searchParams).ids ?? "").split(",").slice(0, 4);
  const ids = [...new Set(raw.map((s) => slugToId(s.trim())).filter((x): x is string => !!x))];
  const courses = (await Promise.all(ids.map((i) => getCourse(i)))).filter((c): c is CourseDetail => !!c);

  if (courses.length < 2) {
    return (
      <>
        <Breadcrumb items={[{ label: "Compare" }]} />
        <EmptyState
          title="Pick two or more courses to compare."
          actions={
            <Link className="btn" href="/courses">
              Search courses
            </Link>
          }
        >
          Add up to four with the &quot;Add to compare&quot; button on a course page, then open this page from the tray.
        </EmptyState>
      </>
    );
  }

  const rows: { label: string; cells: React.ReactNode[] }[] = [
    { label: "Title", cells: courses.map((c) => c.title) },
    { label: "Credits", cells: courses.map((c) => (c.credits ? Number(c.credits) : "unknown")) },
    { label: "Level", cells: courses.map((c) => `${c.level}000`) },
    { label: "Faculty", cells: courses.map((c) => c.facultyName ?? c.faculty) },
    { label: "Subject", cells: courses.map((c) => c.subjectName ?? c.subject) },
    { label: "Campus", cells: courses.map((c) => (c.campuses.length ? c.campuses.join(", ") : "unknown")) },
    {
      label: "Requirements",
      cells: courses.map((c) =>
        c.requirements.length ? (
          <div key={c.id}>
            {overall(c) && <StatusBadge status={overall(c)!} />}
            <p style={{ margin: "6px 0 0", fontSize: "var(--fs-sm)" }}>{c.requirements.map((r) => r.rawText).join(" | ")}</p>
          </div>
        ) : (
          "No prerequisites listed"
        ),
      ),
    },
    {
      label: "Exclusions",
      cells: courses.map((c) => {
        const x = c.relations.filter((r) => r.kind === "exclusion").map((r) => r.toCourse);
        return x.length ? x.join(", ") : "No exclusions listed";
      }),
    },
    { label: "Leads to", cells: courses.map((c) => `${c.unlocks.filter((u) => u.firm).length} courses`) },
  ];
  const visible = rows.filter((r) => !r.cells.every((x) => x === "No prerequisites listed" || x === "No exclusions listed"));

  return (
    <>
      <Breadcrumb items={[{ label: "Compare" }]} />
      <h1>Compare courses</h1>
      <p className="muted">Values come straight from the calendar. No cell is marked best, because none of these fields has one better value.</p>
      <div className="table-scroll" role="region" aria-label="Comparison table" tabIndex={0}>
        <table className="compare">
          <caption className="sr-only">Comparison of {courses.map((c) => c.id).join(", ")}</caption>
          <thead>
            <tr>
              <td />
              {courses.map((c) => (
                <th key={c.id} scope="col">
                  <Link className="code-link" href={`/courses/${c.slug}`}>
                    {c.id}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.label}>
                <th scope="row">{r.label}</th>
                {r.cells.map((cell, i) => (
                  <td key={i}>{cell}</td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row">Offered, instructors, ratings</th>
              <td className="dashed" colSpan={courses.length}>
                Not in our data for any of these courses.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
