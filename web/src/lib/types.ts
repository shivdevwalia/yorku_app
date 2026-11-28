// Shared API contract types. The API (route handlers) and the pages both import these.

export interface Provenance {
  sourceUrl: string;
  retrievedAt: string; // ISO timestamp
  calendarYear: string; // e.g. "2026-2027"
  parserVersion: string;
  status: "ok" | "stale" | "quarantined" | "conflict";
}

export interface CourseSummary {
  id: string; // canonical, e.g. "LE/EECS 2030"
  slug: string; // URL-safe, e.g. "LE-EECS-2030"
  faculty: string;
  subject: string;
  number: string;
  level: number;
  title: string;
  credits: string | null; // "3.00"; null = unknown
}

export interface CourseVariant {
  pid: string;
  catalogCourseId: string;
  title: string;
  credits: string | null;
  language: string | null;
  isPrimary: boolean;
}

export interface CourseRelation {
  kind: "crosslist" | "exclusion";
  toCourse: string;
  toSlug: string | null; // null when the target is not in this catalogue
  targetKnown: boolean;
  sourceText: string;
}

export type ParseStatus = "structured" | "partial" | "unparsed";

/** Requirement tree (specs/06). Leaves have `type`; groups have `op`. */
export type ReqNode =
  | { op: "all" | "any"; children: ReqNode[] }
  | { type: "course"; id: string | null; text: string; resolved: boolean; min_grade?: string }
  | { type: "gpa"; min: number; text: string }
  | { type: "credits"; min: number; text: string; mentions?: string[] }
  | { type: "permission"; text: string }
  | { type: "equivalent"; text: string }
  | { type: "standing"; text: string }
  | { type: "unknown"; text: string; mentions?: string[] };

export interface Requirement {
  kind: "prerequisite" | "corequisite" | "prereq_or_coreq";
  tree: ReqNode;
  parseStatus: ParseStatus;
  rawText: string;
}

export interface Unlock {
  course: CourseSummary;
  kind: string;
  firm: boolean; // false = mentioned in text the parser did not structure
}

export interface CourseDetail extends CourseSummary {
  requirements: Requirement[];
  unlocks: Unlock[];
  description: string;
  rawRequirementText: string; // verbatim, never interpreted in M1
  language: string | null;
  campuses: string[];
  variants: CourseVariant[];
  relations: CourseRelation[];
  facultyName: string | null;
  subjectName: string | null;
  officialUrl: string; // link to the official calendar record
  provenance: Provenance;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface Facet {
  code: string;
  name: string | null;
  courseCount: number;
}

export interface SubjectFacet extends Facet {
  faculty: string;
}

export interface CatalogueInfo {
  calendarYear: string;
  calendarTitle: string;
  retrievedAt: string;
  builtAt: string;
  parserVersion: string;
  courseCount: number;
}

export interface CourseQuery {
  q?: string;
  faculty?: string;
  subject?: string;
  level?: number;
  credits?: string;
  sort?: "code" | "title" | "credits" | "relevance";
  page?: number;
}

export const PAGE_SIZE = 30;

export function courseSlug(id: string): string {
  return id.replace("/", "-").replace(" ", "-");
}

/** Reverse of courseSlug. Returns null if the slug is not shaped like FAC-SUBJ-1234[A]. */
export function slugToId(slug: string): string | null {
  const m = /^([A-Za-z]{2})-([A-Za-z]{2,6})-(\d{4}[A-Za-z]?)$/.exec(slug);
  return m ? `${m[1].toUpperCase()}/${m[2].toUpperCase()} ${m[3].toUpperCase()}` : null;
}

export interface GraphNode extends CourseSummary {
  parseStatus: ParseStatus | "none";
}
export interface GraphEdge {
  from: string;
  to: string;
  kind: string;
  firm: boolean;
}
export interface SearchHit {
  id: string;
  slug: string;
  title: string;
}
export interface ParseReportRow {
  faculty: string;
  structured: number;
  partial: number;
  unparsed: number;
  none: number;
}
