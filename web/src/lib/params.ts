import type { CourseQuery } from "./types";

type Raw = Record<string, string | string[] | undefined>;

function one(v: string | string[] | undefined): string | undefined {
  const s = Array.isArray(v) ? v[0] : v;
  return s && s.trim() ? s.trim() : undefined;
}

const SORTS = ["code", "title", "credits", "relevance"] as const;

/** Parse and validate URL params into a CourseQuery. Invalid values are dropped, never passed on. */
export function parseCourseQuery(raw: Raw): CourseQuery {
  const q: CourseQuery = {};
  const text = one(raw.q);
  if (text) q.q = text.slice(0, 100);
  const faculty = one(raw.faculty);
  if (faculty && /^[A-Za-z]{2}$/.test(faculty)) q.faculty = faculty.toUpperCase();
  const subject = one(raw.subject);
  if (subject && /^[A-Za-z]{2,6}$/.test(subject)) q.subject = subject.toUpperCase();
  const level = Number(one(raw.level));
  if (Number.isInteger(level) && level >= 1 && level <= 9) q.level = level;
  const credits = one(raw.credits);
  if (credits && /^\d{1,2}(\.\d{1,2})?$/.test(credits)) q.credits = Number(credits).toFixed(2);
  const sort = one(raw.sort);
  if (sort && (SORTS as readonly string[]).includes(sort)) q.sort = sort as CourseQuery["sort"];
  const page = Number(one(raw.page));
  if (Number.isInteger(page) && page >= 1 && page <= 10000) q.page = page;
  return q;
}

/** Serialize a CourseQuery back to a query string (omitting defaults) for shareable URLs. */
export function courseQueryString(q: CourseQuery, overrides: Partial<CourseQuery> = {}): string {
  const m = { ...q, ...overrides };
  const p = new URLSearchParams();
  if (m.q) p.set("q", m.q);
  if (m.faculty) p.set("faculty", m.faculty);
  if (m.subject) p.set("subject", m.subject);
  if (m.level) p.set("level", String(m.level));
  if (m.credits) p.set("credits", m.credits);
  if (m.sort && m.sort !== "code") p.set("sort", m.sort);
  if (m.page && m.page > 1) p.set("page", String(m.page));
  const s = p.toString();
  return s ? `?${s}` : "";
}
