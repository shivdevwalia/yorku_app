import Link from "next/link";
import { courseSlug, type ReqNode, type Requirement } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";

export { STATUS_LABEL, StatusBadge } from "./StatusBadge";

const KIND_LABEL: Record<Requirement["kind"], string> = {
  prerequisite: "Prerequisites",
  corequisite: "Corequisites",
  prereq_or_coreq: "Prerequisite or corequisite",
};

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
          {node.min_grade && <span className="chip grade">≥ {node.min_grade}</span>}
          {!node.resolved && <span className="t">outside this catalogue</span>}
        </span>
      );
    case "gpa":
      return (
        <span className="req-leaf">
          <span className="chip gpa">Minimum GPA {node.min}</span>
        </span>
      );
    case "credits":
      return (
        <span className="req-leaf">
          {node.text}
          <span className="chip unknown">rule not checked</span>
        </span>
      );
    case "permission":
      return (
        <span className="req-leaf">
          <span className="chip perm">{node.text.charAt(0).toUpperCase() + node.text.slice(1)}</span>
        </span>
      );
    case "equivalent":
      return (
        <span className="req-leaf">
          <span className="chip unknown">or an equivalent course</span>
        </span>
      );
    case "standing":
      return <span className="req-leaf">{node.text}</span>;
    default:
      return (
        <blockquote className="req-quote">
          <span className="sr-only">Original wording, not interpreted: </span>
          {node.text}
        </blockquote>
      );
  }
}

function isLoose(n: ReqNode) {
  return !("op" in n) && (n.type === "unknown" || n.type === "credits");
}

function Node({ node, nested = false }: { node: ReqNode; nested?: boolean }) {
  if ("op" in node) {
    if (node.children.length === 0) return <p className="muted">No prerequisites listed in the calendar.</p>;
    return (
      <div className={node.op === "any" ? "req req-or" : "req"}>
        <span className="req-label">{node.op === "all" ? "All of" : "One of"}</span>
        <ul>
          {node.children.map((c, i) => (
            <li key={i}>
              <Node node={c} nested />
            </li>
          ))}
        </ul>
      </div>
    );
  }
  const stop = (
    <div className={`req-stop${isLoose(node) ? " loose" : ""}`}>
      <Leaf node={node} />
    </div>
  );
  return nested ? stop : <div className="req">{stop}</div>;
}

export function ReqView({ req }: { req: Requirement }) {
  return (
    <section className={`req-card s-${req.parseStatus}`}>
      <header className="req-head">
        <h3>{KIND_LABEL[req.kind]}</h3>
        <StatusBadge status={req.parseStatus} />
      </header>
      <Node node={req.tree} />
      <details className="orig">
        <summary>Show original text</summary>
        <p>{req.rawText}</p>
      </details>
    </section>
  );
}
