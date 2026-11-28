import type { Metadata } from "next";
import Link from "next/link";
import { ChartGraph } from "@/components/ChartGraph";
import { getChartGraph } from "@/lib/graph";
import { parseCourseQuery } from "@/lib/params";
import { catalogueReady, listFaculties } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Course chart" };

export default async function Chart({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!(await catalogueReady())) return <p className="notice">The catalogue has not been loaded yet.</p>;
  const q = parseCourseQuery(await searchParams);
  const faculties = await listFaculties();
  const hasFilter = !!(q.faculty || q.subject || q.level);
  const data = hasFilter ? await getChartGraph(q) : null;
  const linked = data ? new Set(data.edges.flatMap((e) => [e.from, e.to])) : new Set<string>();
  return (
    <>
      <h1>Course chart</h1>
      <p className="muted prose">
        How courses lead to each other, drawn by level. Pick a faculty or subject to draw it. This is a map of what the
        catalogue says, not an eligibility calculator.
      </p>
      <form method="get" className="filters" aria-label="Chart filters">
        <label>
          Faculty
          <select name="faculty" defaultValue={q.faculty ?? ""}>
            <option value="">Any</option>
            {faculties.map((f) => (
              <option key={f.code} value={f.code}>
                {f.code} {f.name ?? ""}
              </option>
            ))}
          </select>
        </label>
        <label>
          Subject code
          <input name="subject" defaultValue={q.subject ?? ""} placeholder="e.g. EECS" maxLength={6} />
        </label>
        <label>
          Level
          <select name="level" defaultValue={q.level ?? ""}>
            <option value="">All levels</option>
            {[1, 2, 3, 4].map((l) => (
              <option key={l} value={l}>
                {l}000
              </option>
            ))}
          </select>
        </label>
        <div className="actions">
          <button type="submit">Draw chart</button>
        </div>
      </form>

      {!data && <p className="notice">Choose a faculty, subject or level to draw the chart.</p>}
      {data && (
        <>
          <p role="status">
            {data.nodes.length} courses drawn
            {data.total > data.limit && ` (first ${data.limit} of ${data.total}; narrow the filter to see the rest)`},{" "}
            {data.edges.length} links.
          </p>
          <div className="legend" aria-hidden="true">
            <span>Dot colour: subject</span>
            <span>Outlined dot: requirements not fully interpreted</span>
            <span>Dashed line: only mentioned in text that is not fully interpreted</span>
          </div>
          {data.nodes.length > 0 && <ChartGraph nodes={data.nodes} edges={data.edges} />}
          <h2>Table version</h2>
          <div className="table-scroll">
            <table className="plain">
              <thead>
                <tr>
                  <th scope="col">Course</th>
                  <th scope="col">Title</th>
                  <th scope="col">Requires</th>
                  <th scope="col">Leads to</th>
                </tr>
              </thead>
              <tbody>
                {data.nodes
                  .filter((n) => linked.has(n.id))
                  .map((n) => (
                    <tr key={n.id}>
                      <th scope="row">
                        <Link href={`/courses/${n.slug}`}>{n.id}</Link>
                      </th>
                      <td>{n.title}</td>
                      <td>{data.edges.filter((e) => e.to === n.id).map((e) => e.from).join(", ") || "none listed"}</td>
                      <td>{data.edges.filter((e) => e.from === n.id).map((e) => e.to).join(", ") || "none listed"}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
