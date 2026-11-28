import Link from "next/link";
import type { CourseSummary, ParseStatus } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";

export function CourseRow({ c, status }: { c: CourseSummary; status?: ParseStatus | "none" }) {
  return (
    <li>
      <Link className="course-row" href={`/courses/${c.slug}`}>
        <span className="r-code">{c.id}</span>
        <span className="r-title">{c.title}</span>
        <span className="r-meta">
          <span>{c.faculty}</span>
          <span>Level {c.level}000</span>
        </span>
        <span className="r-credits">{c.credits ? `${Number(c.credits)} cr` : "credits unknown"}</span>
        {status && status !== "none" && (
          <span className="r-status">
            <StatusBadge status={status} />
          </span>
        )}
      </Link>
    </li>
  );
}
