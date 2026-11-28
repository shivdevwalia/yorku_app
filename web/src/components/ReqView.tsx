import Link from "next/link";
import { courseSlug, type ParseStatus, type ReqNode, type Requirement } from "@/lib/types";

export const STATUS_LABEL: Record<ParseStatus, string> = {
  structured: "Interpreted",
  partial: "Partly interpreted",
  unparsed: "Not interpreted",
};

const KIND_LABEL: Record<Requirement["kind"], string> = {
  prerequisite: "Prerequisite",
  corequisite: "Corequisite",
  prereq_or_coreq: "Prerequisite or corequisite",
};

export function StatusBadge({ status }: { status: ParseStatus }) {
  return <span className={`badge status-${status}`}>{STATUS_LABEL[status]}</span>;
}

function Leaf({ node }: { node: Exclude<ReqNode, { op: unknown }> }) {
  switch (node.type) {
    case "course":
      return (
        <span className="req-leaf">
          {node.resolved && node.id ? (
            <Link href={`/courses/${courseSlug(node.id)}`} className="code-link">
              {node.id}
            </Link>
          ) : (
            <span className="code-link outside" title="Not in this catalogue">
              {node.id ?? node.text}
            </span>
          )}
          {node.min_grade && <span className="chip">min grade {node.min_grade}</span>}
          {!node.resolved && <span className="muted"> (outside this catalogue)</span>}
        </span>
      );
    case "gpa":
      return <span className="req-leaf">GPA of at least {node.min} <span className="muted">(as stated)</span></span>;
    case "credits":
      return <span className="req-leaf">{node.text} <span className="chip">credit rule, not interpreted</span></span>;
    case "permission":
      return <span className="req-leaf">{node.text} <span className="chip">cannot be checked</span></span>;
    case "equivalent":
      return <span className="req-leaf">an equivalent course <span className="chip">cannot be checked</span></span>;
    case "standing":
      return <span className="req-leaf">{node.text}</span>;
    default:
      return (
        <span className="req-leaf unknown">
          <span className="chip warn">not interpreted</span> {node.text}
        </span>
      );
  }
}

function Node({ node, depth }: { node: ReqNode; depth: number }) {
  if ("op" in node) {
    if (node.children.length === 0) return <span className="muted">None required.</span>;
    return (
      <div className={`req-group ${node.op}`}>
        <div className="req-op">{node.op === "all" ? "All of" : "One of"}</div>
        <ul>
          {node.children.map((c, i) => (
            <li key={i}>
              <Node node={c} depth={depth + 1} />
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return <Leaf node={node} />;
}

export function ReqView({ req }: { req: Requirement }) {
  return (
    <section className="card req">
      <header className="req-head">
        <h3>{KIND_LABEL[req.kind]}</h3>
        <StatusBadge status={req.parseStatus} />
      </header>
      <Node node={req.tree} depth={0} />
      <details className="orig">
        <summary>Original text</summary>
        <p>{req.rawText}</p>
      </details>
    </section>
  );
}
