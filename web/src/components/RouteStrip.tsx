import Link from "next/link";
import type { CourseSummary } from "@/lib/types";

/** Slim strip: up to 2 prerequisites, this course, up to 2 courses it leads to. */
export function RouteStrip({
  here,
  before,
  after,
  prereqNote,
  treeHref,
}: {
  here: CourseSummary;
  before: CourseSummary[];
  after: CourseSummary[];
  prereqNote: string | null;
  treeHref: string;
}) {
  const stop = (c: CourseSummary) => (
    <Link className="rs-stop" href={`/courses/${c.slug}`} title={c.title}>
      <span className="code">{c.id}</span>
    </Link>
  );
  return (
    <nav className="route-strip" aria-label="Route: what comes before and after this course">
      {before.length > 0 ? (
        before.slice(0, 2).map((c) => (
          <span key={c.id} style={{ display: "contents" }}>
            {stop(c)}
            <span className="rs-line" aria-hidden="true" />
          </span>
        ))
      ) : prereqNote ? (
        <>
          <span className="rs-stop ghost">
            <span>{prereqNote}</span>
          </span>
          <span className="rs-line dash" aria-hidden="true" />
        </>
      ) : null}
      <span className="rs-stop here" aria-current="page">
        <span className="code">{here.id}</span>
        <small>You are here</small>
      </span>
      {after.slice(0, 2).map((c) => (
        <span key={c.id} style={{ display: "contents" }}>
          <span className="rs-line" aria-hidden="true" />
          {stop(c)}
        </span>
      ))}
      <Link href={treeHref} style={{ marginLeft: "auto", paddingLeft: 16, whiteSpace: "nowrap", flex: "none" }}>
        Open full route map →
      </Link>
    </nav>
  );
}
