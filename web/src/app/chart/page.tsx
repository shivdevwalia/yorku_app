import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { ChartGraph } from "@/components/ChartGraph";
import { GraphLegend } from "@/components/TreeGraph";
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
  if (!(await catalogueReady()))
    return (
      <div className="callout warn" role="status">
        <h2>The catalogue isn&apos;t loaded yet.</h2>
        <p>Load the catalogue and refresh.</p>
      </div>
    );
  const q = parseCourseQuery(await searchParams);
  const faculties = await listFaculties();
  const hasFilter = !!(q.faculty || q.subject || q.level);
  const data = hasFilter ? await getChartGraph(q) : null;
  const linked = data ? new Set(data.edges.flatMap((e) => [e.from, e.to])) : new Set<string>();
  return (
    <>
      <Breadcrumb items={[{ label: "Course chart" }]} />
      <h1>Course chart</h1>
      <p className="muted">Each dot is a course. Columns are levels, colour is subject. Up to 300 courses per drawing.</p>
      <form method="get" className="controls" aria-label="Chart filters">
        <label className="field">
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
        <label className="field">
          Subject code
          <input name="subject" type="text" defaultValue={q.subject ?? ""} placeholder="e.g. EECS" maxLength={6} />
        </label>
        <label className="field">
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
        <button className="btn" type="submit" style={{ alignSelf: "end" }}>
          Draw chart
        </button>
      </form>

      {!data && (
        <div className="callout" role="status">
          <h2>Choose what to draw.</h2>
          <p>A chart of every course would be unreadable. Pick a faculty, a subject or a level.</p>
        </div>
      )}
      {data && (
        <>
          <p role="status">
            {data.nodes.length} courses drawn, {data.edges.length} links.
          </p>
          {data.total > data.limit && (
            <div className="callout" role="status">
              Showing the first {data.limit} of {data.total} matching courses. Narrow by subject or level to see all of them.
            </div>
          )}
          <GraphLegend chart />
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
