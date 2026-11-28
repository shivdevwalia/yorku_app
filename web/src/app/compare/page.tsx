import type { Metadata } from "next";
import Link from "next/link";
import { catalogueReady, getCourse } from "@/lib/queries";
import { slugToId, type CourseDetail } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Compare courses" };

type Row = {
  label: string;
  cells: string[];
  /** Cells to highlight. Unused today: no catalogue field has a single better value. */
  best?: number[];
};

function reqSummary(c: CourseDetail): string {
  if (c.requirements.length === 0) return "none listed";
  return c.requirements.map((r) => r.rawText).join(" | ");
}

export default async function Compare({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  if (!(await catalogueReady())) return <p className="notice">The catalogue has not been loaded yet.</p>;
  const raw = ((await searchParams).ids ?? "").split(",").slice(0, 4);
  const ids = [...new Set(raw.map((s) => slugToId(s.trim())).filter((x): x is string => !!x))];
  const courses = (await Promise.all(ids.map((i) => getCourse(i)))).filter((c): c is CourseDetail => !!c);

  if (courses.length < 2) {
    return (
      <>
        <h1>Compare courses</h1>
        <p className="muted prose">
          Add two to four courses with the &quot;Add to compare&quot; button on a course page, then open this page from
          the tray at the bottom of the screen.
        </p>
        <p>
          <Link className="btn" href="/courses">
            Browse courses
          </Link>
        </p>
      </>
    );
  }

  const credits = courses.map((c) => c.credits);
  const rows: Row[] = [
    { label: "Title", cells: courses.map((c) => c.title) },
    { label: "Faculty", cells: courses.map((c) => c.facultyName ?? c.faculty) },
    { label: "Subject", cells: courses.map((c) => c.subjectName ?? c.subject) },
    { label: "Level", cells: courses.map((c) => `${c.level}000`) },
    {
      label: "Credits",
      cells: credits.map((c) => c ?? "unknown"),
    },
    { label: "Campus", cells: courses.map((c) => (c.campuses.length ? c.campuses.join(", ") : "unknown")) },
    { label: "Requirements", cells: courses.map(reqSummary) },
    {
      label: "Interpretation",
      cells: courses.map((c) =>
        c.requirements.length ? [...new Set(c.requirements.map((r) => r.parseStatus))].join(", ") : "n/a",
      ),
    },
    {
      label: "Exclusions",
      cells: courses.map((c) => {
        const x = c.relations.filter((r) => r.kind === "exclusion").map((r) => r.toCourse);
        return x.length ? x.join(", ") : "none listed";
      }),
    },
    {
      label: "Leads to",
      cells: courses.map((c) => {
        const firm = c.unlocks.filter((u) => u.firm);
        return firm.length ? `${firm.length} courses` : "none found";
      }),
    },
  ];
  // Hide rows that are identical-and-empty for all courses.
  const visible = rows.filter((r) => !r.cells.every((x) => x === "none listed" || x === "n/a" || x === "none found"));

  return (
    <>
      <h1>Compare courses</h1>
      <p className="muted">
        Values come straight from the catalogue. Rows that are empty for every course are hidden. No cell is marked
        &quot;best&quot; because none of these fields has a single better value.
      </p>
      <div className="table-scroll">
        <table className="compare">
          <thead>
            <tr>
              <td />
              {courses.map((c) => (
                <th key={c.id} scope="col">
                  <Link href={`/courses/${c.slug}`}>{c.id}</Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.label}>
                <th scope="row">{r.label}</th>
                {r.cells.map((cell, i) => (
                  <td key={i} className={r.best?.includes(i) ? "best" : ""}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
