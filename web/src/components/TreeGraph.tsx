import Link from "next/link";
import type { GraphEdge, GraphNode } from "@/lib/types";

export function subjectHue(subject: string): number {
  let h = 0;
  for (const ch of subject) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}

interface Placed extends GraphNode {
  col: number;
  x: number;
  y: number;
}

const W = 148;
const H = 52;
const COL_W = 188;
const PAD = 24;
const GAP = 10;
const LABEL_W = 44;
const MAX_FORWARD = 12;

/** Columns by distance from the focus (prerequisites negative, unlocks +1); lanes by course level. */
function layout(focus: string, nodes: GraphNode[], edges: GraphEdge[]) {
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

  const usable = nodes.filter((n) => col.has(n.id));
  const forward = usable.filter((n) => (col.get(n.id) ?? 0) > 0).sort((a, b) => a.id.localeCompare(b.id));
  const hidden = new Set(forward.slice(MAX_FORWARD).map((n) => n.id));
  const shown = usable.filter((n) => !hidden.has(n.id));

  const levels = [...new Set(shown.map((n) => n.level))].sort((a, b) => b - a); // 4000 at top
  const cols = [...new Set(shown.map((n) => col.get(n.id)!))].sort((a, b) => a - b);
  const minCol = cols[0];
  const cellCount = new Map<string, number>();
  const laneNeed = new Map<number, number>();
  for (const n of shown) {
    const k = `${col.get(n.id)}|${n.level}`;
    cellCount.set(k, (cellCount.get(k) ?? 0) + 1);
    laneNeed.set(n.level, Math.max(laneNeed.get(n.level) ?? 1, cellCount.get(k)!));
  }
  const laneTop = new Map<number, number>();
  const laneH = new Map<number, number>();
  let y = PAD + 8;
  for (const l of levels) {
    const h = (laneNeed.get(l) ?? 1) * (H + GAP) + GAP + 16;
    laneTop.set(l, y);
    laneH.set(l, h);
    y += h;
  }
  const seen = new Map<string, number>();
  const placed: Placed[] = [...shown]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((n) => {
      const c = col.get(n.id)!;
      const k = `${c}|${n.level}`;
      const i = seen.get(k) ?? 0;
      seen.set(k, i + 1);
      return { ...n, col: c, x: LABEL_W + PAD + (c - minCol) * COL_W, y: laneTop.get(n.level)! + 12 + i * (H + GAP) };
    });
  return {
    placed,
    levels,
    laneTop,
    laneH,
    width: LABEL_W + PAD * 2 + (cols.length - 1) * COL_W + W,
    height: y + PAD,
    hiddenCount: hidden.size,
  };
}

export function TreeGraph({ focus, nodes, edges }: { focus: string; nodes: GraphNode[]; edges: GraphEdge[] }) {
  const L = layout(focus, nodes, edges);
  const pos = new Map(L.placed.map((p) => [p.id, p]));
  const prereqCount = edges.filter((e) => e.to === focus).length;
  const focusNode = pos.get(focus);
  return (
    <>
      <div className="graph-scroll" tabIndex={0} aria-label="Prerequisite map, scrollable">
        <svg
          role="group"
          aria-label={`Prerequisite map for ${focus}: ${L.placed.length} courses. A text version follows below.`}
          width={L.width}
          height={L.height}
          viewBox={`0 0 ${L.width} ${L.height}`}
        >
          <defs>
            <marker id="arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0 0 L8 4 L0 8 z" fill="var(--edge)" />
            </marker>
          </defs>
          {L.levels.map((l, i) => (
            <g key={l} aria-hidden="true">
              <rect x={0} y={L.laneTop.get(l)!} width={L.width} height={L.laneH.get(l)!} className={i % 2 ? "lane-b" : "lane-a"} />
              <text x={12} y={L.laneTop.get(l)! + 22} className="lane-label">
                {l}000
              </text>
            </g>
          ))}
          {focusNode && (
            <text x={focusNode.x + W / 2} y={focusNode.y - 8} textAnchor="middle" className="here-label">
              YOU ARE HERE
            </text>
          )}
          {edges.map((e, i) => {
            const a = pos.get(e.from);
            const b = pos.get(e.to);
            if (!a || !b) return null;
            const x1 = a.x + W;
            const y1 = a.y + H / 2;
            const x2 = b.x;
            const y2 = b.y + H / 2;
            return (
              <path
                key={i}
                d={`M${x1},${y1} C${x1 + 60},${y1} ${x2 - 60},${y2} ${x2 - 2},${y2}`}
                className={e.firm ? "edge" : "edge loose"}
                markerEnd="url(#arrow)"
              />
            );
          })}
          {L.placed.map((p) => {
            const uncertain = p.parseStatus === "partial" || p.parseStatus === "unparsed";
            const credits = p.credits ? `${Number(p.credits)} credits` : "credits unknown";
            return (
              <g key={p.id} transform={`translate(${p.x},${p.y})`} className={p.id === focus ? "node focus" : "node"}>
                <a
                  href={`/tree/courses/${p.slug}`}
                  aria-label={`${p.id}, ${p.title}, ${credits}, ${uncertain ? "requirements not fully interpreted" : "requirements interpreted"}`}
                >
                  <title>{`${p.id} ${p.title}`}</title>
                  {p.id === focus && <rect x={-4} y={-4} width={W + 8} height={H + 8} rx={14} className="ring" />}
                  <rect width={W} height={H} rx={10} className={uncertain ? "box dash" : "box"} />
                  <rect width={4} height={H - 12} x={0} y={6} rx={2} style={{ fill: `hsl(${subjectHue(p.subject)} var(--subj-s) var(--subj-l))` }} />
                  <text x={14} y={22} className="n-code">
                    {p.id}
                  </text>
                  <text x={W - 10} y={22} textAnchor="end" className="n-title">
                    {p.credits ? Number(p.credits).toFixed(1) : ""}
                  </text>
                  <text x={14} y={40} className="n-title">
                    {p.title.length > 22 ? `${p.title.slice(0, 21)}…` : p.title}
                  </text>
                </a>
              </g>
            );
          })}
        </svg>
      </div>
      {prereqCount === 0 && <p className="muted">No structured prerequisites found for this course.</p>}
      {L.hiddenCount > 0 && (
        <p className="muted">
          Showing {MAX_FORWARD} of {MAX_FORWARD + L.hiddenCount} courses that list this one. All of them are in the text
          version below.
        </p>
      )}
    </>
  );
}

export function GraphLegend({ chart = false }: { chart?: boolean }) {
  return (
    <div className="legend" aria-label="Legend">
      <span>
        <svg width="28" height="8" aria-hidden="true">
          <line x1="0" y1="4" x2="28" y2="4" stroke="var(--edge)" strokeWidth="2" />
        </svg>
        Rule interpreted
      </span>
      <span>
        <svg width="28" height="8" aria-hidden="true">
          <line x1="0" y1="4" x2="28" y2="4" stroke="var(--edge)" strokeWidth="2" strokeDasharray="6 4" />
        </svg>
        Mentioned loosely or not fully interpreted
      </span>
      <span>
        <svg width="14" height="14" aria-hidden="true">
          {chart ? (
            <circle cx="7" cy="7" r="5" fill="var(--surface)" stroke="var(--text-2)" strokeWidth="2.5" strokeDasharray="3 2" />
          ) : (
            <rect x="1" y="2" width="12" height="10" rx="3" fill="none" stroke="var(--border-strong)" strokeWidth="1.5" strokeDasharray="4 3" />
          )}
        </svg>
        Requirements not fully interpreted
      </span>
      <span>Colour: subject (the code is always shown)</span>
    </div>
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
              {!e.firm && <span className="chip warn">uncertain: mentioned in text that is not fully interpreted</span>}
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
      <h2>Text version of this map</h2>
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
                {!e.firm && <span className="chip warn">uncertain: mentioned in text that is not fully interpreted</span>}
              </li>
            ) : null;
          })}
        </ul>
      ) : (
        <p className="muted">
          No courses in our catalogue list this course in their requirements. Some rules aren&apos;t interpreted, so this
          may be incomplete.
        </p>
      )}
    </div>
  );
}
