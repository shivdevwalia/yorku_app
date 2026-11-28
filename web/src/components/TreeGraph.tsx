import Link from "next/link";
import type { GraphEdge, GraphNode } from "@/lib/types";

export function subjectHue(subject: string): number {
  let h = 0;
  for (const ch of subject) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}

interface Placed extends GraphNode {
  col: number;
  row: number;
}

const W = 176;
const H = 46;
const GX = 64;
const GY = 16;
const MAX_FORWARD = 12;

/** Assign columns: focus 0, prerequisites -1, -2, ..., unlocked courses +1. */
function layout(focus: string, nodes: GraphNode[], edges: GraphEdge[]): Placed[] {
  const col = new Map<string, number>([[focus, 0]]);
  let frontier = [focus];
  for (let d = 1; d <= 4 && frontier.length; d++) {
    const next: string[] = [];
    for (const e of edges) {
      if (frontier.includes(e.to) && !col.has(e.from)) {
        col.set(e.from, -d);
        next.push(e.from);
      }
    }
    frontier = next;
  }
  for (const e of edges) if (e.from === focus && !col.has(e.to)) col.set(e.to, 1);
  const byCol = new Map<number, GraphNode[]>();
  for (const n of nodes) {
    const c = col.get(n.id);
    if (c === undefined) continue;
    byCol.set(c, [...(byCol.get(c) ?? []), n]);
  }
  const placed: Placed[] = [];
  for (const [c, list] of byCol) {
    list.sort((a, b) => a.id.localeCompare(b.id));
    if (c > 0 && list.length > MAX_FORWARD) list.length = MAX_FORWARD;
    list.forEach((n, row) => placed.push({ ...n, col: c, row }));
  }
  return placed;
}

export function TreeGraph({ focus, nodes, edges }: { focus: string; nodes: GraphNode[]; edges: GraphEdge[] }) {
  const placed = layout(focus, nodes, edges);
  const forwardTotal = new Set(edges.filter((e) => e.from === focus).map((e) => e.to)).size;
  const minCol = Math.min(...placed.map((p) => p.col));
  const maxCol = Math.max(...placed.map((p) => p.col));
  const maxRows = Math.max(...placed.map((p) => p.row)) + 1;
  const width = (maxCol - minCol + 1) * (W + GX) - GX + 8;
  const height = maxRows * (H + GY) - GY + 8;
  const pos = new Map(placed.map((p) => [p.id, p]));
  const colHeight = (c: number) => placed.filter((p) => p.col === c).length * (H + GY) - GY;
  const x = (c: number) => (c - minCol) * (W + GX) + 4;
  const y = (p: Placed) => p.row * (H + GY) + 4 + (height - 8 - colHeight(p.col)) / 2;

  return (
    <>
    <div className="graph-scroll">
      <svg
        role="group"
        aria-label="Prerequisite graph. A text version follows below."
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
      >
        {edges.map((e, i) => {
          const a = pos.get(e.from);
          const b = pos.get(e.to);
          if (!a || !b) return null;
          const x1 = x(a.col) + W;
          const y1 = y(a) + H / 2;
          const x2 = x(b.col);
          const y2 = y(b) + H / 2;
          const mx = (x1 + x2) / 2;
          return (
            <path
              key={i}
              d={`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`}
              className={e.firm ? "edge" : "edge loose"}
              fill="none"
            />
          );
        })}
        {placed.map((p) => (
          <g key={p.id} transform={`translate(${x(p.col)},${y(p)})`} className={p.id === focus ? "node focus" : "node"}>
            <a href={`/tree/courses/${p.slug}`}>
              <title>{`${p.id} ${p.title}`}</title>
              <rect
                width={W}
                height={H}
                rx={8}
                className={p.parseStatus === "partial" || p.parseStatus === "unparsed" ? "box unk" : "box"}
              />
              <rect width={5} height={H} rx={2} className="stripe" style={{ fill: `hsl(${subjectHue(p.subject)} 65% 50%)` }} />
              <text x={14} y={19} className="n-code">
                {p.id}
              </text>
              <text x={14} y={36} className="n-title">
                {p.title.length > 24 ? `${p.title.slice(0, 23)}…` : p.title}
              </text>
            </a>
          </g>
        ))}
      </svg>
    </div>
    {forwardTotal > MAX_FORWARD && (
      <p className="muted">
        Showing {MAX_FORWARD} of {forwardTotal} courses that list this one. All of them are in the text version below.
      </p>
    )}
    </>
  );
}

/** Text equivalent of the graph (specs/05: the graph is never the only representation). */
export function TreeText({ focus, nodes, edges }: { focus: string; nodes: GraphNode[]; edges: GraphEdge[] }) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const seen = new Set<string>();
  const prereqs = (id: string, depth: number): React.ReactNode => {
    const incoming = edges.filter((e) => e.to === id);
    if (!incoming.length || depth > 3) return null;
    return (
      <ul>
        {incoming.map((e) => {
          const n = byId.get(e.from);
          if (!n) return null;
          const again = seen.has(`${id}>${e.from}`);
          seen.add(`${id}>${e.from}`);
          return (
            <li key={e.from + e.to + e.kind}>
              <Link href={`/courses/${n.slug}`}>{n.id}</Link> {n.title}
              {!e.firm && <span className="chip warn">mentioned in text that is not fully interpreted</span>}
              {e.kind === "prereq_or_coreq" && <span className="chip">prerequisite or corequisite</span>}
              {!again && prereqs(e.from, depth + 1)}
            </li>
          );
        })}
      </ul>
    );
  };
  const unlocks = edges.filter((e) => e.from === focus);
  return (
    <div className="tree-text">
      <h3>Before this course</h3>
      {edges.some((e) => e.to === focus) ? prereqs(focus, 0) : <p className="muted">No structured prerequisites found.</p>}
      <h3>After this course</h3>
      {unlocks.length ? (
        <ul>
          {unlocks.map((e) => {
            const n = byId.get(e.to);
            return n ? (
              <li key={e.to + e.kind}>
                <Link href={`/courses/${n.slug}`}>{n.id}</Link> {n.title}
                {!e.firm && <span className="chip warn">mentioned in text that is not fully interpreted</span>}
              </li>
            ) : null;
          })}
        </ul>
      ) : (
        <p className="muted">No courses list this one as a requirement. This may be incomplete: some rules are not interpreted.</p>
      )}
    </div>
  );
}
