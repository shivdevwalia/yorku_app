import type { GraphEdge, GraphNode } from "@/lib/types";
import { subjectHue } from "./TreeGraph";

const COL_W = 210;
const ROW_H = 22;
const PAD = 16;

/** Layered chart: one column per course level, nodes colored by subject, unknown rules outlined. */
export function ChartGraph({ nodes, edges }: { nodes: GraphNode[]; edges: GraphEdge[] }) {
  const levels = [...new Set(nodes.map((n) => n.level))].sort();
  const colOf = new Map(levels.map((l, i) => [l, i]));
  const rows = new Map<number, number>();
  const placed = nodes.map((n) => {
    const row = rows.get(n.level) ?? 0;
    rows.set(n.level, row + 1);
    return { ...n, x: PAD + (colOf.get(n.level) ?? 0) * COL_W, y: PAD + 28 + row * ROW_H };
  });
  const pos = new Map(placed.map((p) => [p.id, p]));
  const height = PAD * 2 + 28 + Math.max(...rows.values(), 1) * ROW_H;
  const width = PAD * 2 + levels.length * COL_W;
  const connected = new Set(edges.flatMap((e) => [e.from, e.to]));
  return (
    <div className="graph-scroll tall">
      <svg role="img" aria-label="Course relationship chart. A table version follows below." width={width} height={height}>
        {levels.map((l) => (
          <text key={l} x={PAD + (colOf.get(l) ?? 0) * COL_W} y={PAD + 12} className="col-head">
            {l}000 level
          </text>
        ))}
        {edges.map((e, i) => {
          const a = pos.get(e.from);
          const b = pos.get(e.to);
          if (!a || !b) return null;
          const x1 = a.x + 160;
          const x2 = b.x;
          const mx = (x1 + x2) / 2;
          return (
            <path
              key={i}
              d={`M${x1},${a.y + 8} C${mx},${a.y + 8} ${mx},${b.y + 8} ${x2},${b.y + 8}`}
              className={e.firm ? "edge thin" : "edge thin loose"}
              fill="none"
            />
          );
        })}
        {placed.map((p) => (
          <a key={p.id} href={`/tree/courses/${p.slug}`}>
            <title>{`${p.id} ${p.title}`}</title>
            <g className={connected.has(p.id) ? "cnode" : "cnode lonely"}>
              {(() => {
                const unc = p.parseStatus === "partial" || p.parseStatus === "unparsed";
                const subj = `hsl(${subjectHue(p.subject)} var(--subj-s) var(--subj-l))`;
                return (
                  <circle
                    cx={p.x + 6}
                    cy={p.y + 8}
                    r={5}
                    style={unc ? { fill: "var(--surface)", stroke: subj } : { fill: subj }}
                    strokeWidth={unc ? 2.5 : 0}
                    strokeDasharray={p.parseStatus === "unparsed" ? "3 2" : undefined}
                  />
                );
              })()}
              <text x={p.x + 16} y={p.y + 12} className="c-label">
                {p.id}
              </text>
            </g>
          </a>
        ))}
      </svg>
    </div>
  );
}
