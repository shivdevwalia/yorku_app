import { pool } from "./db";
import {
  PAGE_SIZE,
  courseSlug,
  type CatalogueInfo,
  type CourseDetail,
  type CourseQuery,
  type CourseSummary,
  type Facet,
  type Page,
  type ParseStatus,
  type ReqNode,
  type Requirement,
  type Unlock,
  type SubjectFacet,
} from "./types";

type Row = Record<string, unknown>;

export function toSummary(r: Row): CourseSummary {
  return {
    id: r.id as string,
    slug: courseSlug(r.id as string),
    faculty: r.faculty_code as string,
    subject: r.subject_code as string,
    number: r.number as string,
    level: r.level as number,
    title: r.title as string,
    credits: (r.credits as string | null) ?? null,
  };
}

/** True when the catalogue schema has been published. */
export async function catalogueReady(): Promise<boolean> {
  try {
    const r = await pool().query("SELECT 1 FROM catalogue.catalogue_meta LIMIT 1");
    return r.rowCount !== null && r.rowCount > 0;
  } catch {
    return false;
  }
}

export async function getCatalogueInfo(): Promise<CatalogueInfo | null> {
  try {
    const meta = await pool().query("SELECT key, value FROM catalogue.catalogue_meta");
    const m = Object.fromEntries(meta.rows.map((r: Row) => [r.key as string, r.value as string]));
    const n = await pool().query("SELECT count(*)::int AS n FROM catalogue.course");
    return {
      calendarYear: m.calendar_year,
      calendarTitle: m.calendar_title,
      retrievedAt: m.retrieved_at,
      builtAt: m.built_at,
      parserVersion: m.parser_version,
      courseCount: n.rows[0].n,
    };
  } catch {
    return null;
  }
}

/** Prefix-matching tsquery text: "algo des" becomes "algo:* & des:*". Empty when no word characters. */
export function prefixQuery(text: string): string {
  const words = text.match(/[\p{L}\p{N}]+/gu) ?? [];
  return words.slice(0, 8).map((w) => `${w}:*`).join(" & ");
}

const CODE_LIKE = /^(?:([A-Za-z]{2})\/)?([A-Za-z]{2,6})?\s*(\d{1,4}[A-Za-z]?)?$/;

/** Build the WHERE clause. Code-like input ("eecs 20", "LE/EECS 2030") matches code prefixes. */
export function buildWhere(q: CourseQuery): { sql: string; params: unknown[]; textParam: number | null } {
  const where: string[] = [];
  const params: unknown[] = [];
  let textParam: number | null = null;
  const add = (v: unknown) => {
    params.push(v);
    return `$${params.length}`;
  };
  const text = q.q?.trim();
  if (text) {
    const m = CODE_LIKE.exec(text);
    if (m && (m[2] || m[3])) {
      const parts: string[] = [];
      if (m[1]) parts.push(`faculty_code = ${add(m[1].toUpperCase())}`);
      if (m[2]) parts.push(`subject_code LIKE ${add(m[2].toUpperCase() + "%")}`);
      if (m[3]) parts.push(`number LIKE ${add(m[3].toUpperCase() + "%")}`);
      // also allow title matches for single words that happen to look like codes ("math")
      const pq = prefixQuery(text);
      if (pq) {
        const ts = add(pq);
        textParam = params.length;
        where.push(`((${parts.join(" AND ")}) OR search @@ to_tsquery('english', ${ts}))`);
      } else {
        where.push(`(${parts.join(" AND ")})`);
      }
    } else {
      const pq = prefixQuery(text);
      if (pq) {
        const ts = add(pq);
        textParam = params.length;
        where.push(`search @@ to_tsquery('english', ${ts})`);
      } else {
        where.push("false");
      }
    }
  }
  if (q.faculty) where.push(`faculty_code = ${add(q.faculty.toUpperCase())}`);
  if (q.subject) where.push(`subject_code = ${add(q.subject.toUpperCase())}`);
  if (q.level) where.push(`level = ${add(q.level)}`);
  if (q.credits) where.push(`credits = ${add(q.credits)}`);
  return { sql: where.length ? `WHERE ${where.join(" AND ")}` : "", params, textParam };
}

export async function listCourses(q: CourseQuery): Promise<Page<CourseSummary>> {
  const page = Math.max(1, Math.floor(q.page ?? 1));
  const { sql, params, textParam } = buildWhere(q);
  let order = "faculty_code, subject_code, number";
  if (q.sort === "title") order = "title, id";
  else if (q.sort === "credits") order = "credits NULLS LAST, id";
  else if (q.sort === "relevance" && textParam)
    order = `ts_rank(search, to_tsquery('english', $${textParam})) DESC, id`;
  const total = await pool().query(`SELECT count(*)::int AS n FROM catalogue.course ${sql}`, params);
  const rows = await pool().query(
    `SELECT id, faculty_code, subject_code, number, level, title, credits
       FROM catalogue.course ${sql}
       ORDER BY ${order}
       LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
    params,
  );
  return { items: rows.rows.map(toSummary), total: total.rows[0].n, page, pageSize: PAGE_SIZE };
}

export async function getCourse(id: string): Promise<CourseDetail | null> {
  const c = await pool().query(
    `SELECT c.*, f.name AS faculty_name, s.name AS subject_name, m.value AS catalog_id
       FROM catalogue.course c
       JOIN catalogue.faculty f ON f.code = c.faculty_code
       JOIN catalogue.subject s ON s.code = c.subject_code AND s.faculty_code = c.faculty_code
       LEFT JOIN catalogue.catalogue_meta m ON m.key = 'catalog_id'
      WHERE c.id = $1`,
    [id],
  );
  if (c.rowCount === 0) return null;
  const r = c.rows[0] as Row;
  const [variants, relations, reqs, unlocks] = await Promise.all([
    pool().query(
      `SELECT pid, catalog_course_id, title, credits, language, is_primary
         FROM catalogue.course_variant WHERE course_id = $1
        ORDER BY is_primary DESC, pid`,
      [id],
    ),
    pool().query(
      `SELECT kind, to_course, target_known, source_text
         FROM catalogue.course_relation WHERE from_course = $1 ORDER BY kind, to_course`,
      [id],
    ),
    pool().query(
      `SELECT kind, tree, parse_status, raw_text FROM catalogue.requirement
        WHERE course_id = $1 ORDER BY ord`,
      [id],
    ),
    pool().query(
      `SELECT u.kind, u.firm, c.id, c.faculty_code, c.subject_code, c.number, c.level, c.title, c.credits
         FROM catalogue.course_unlock u JOIN catalogue.course c ON c.id = u.to_course
        WHERE u.from_course = $1 ORDER BY u.firm DESC, c.id`,
      [id],
    ),
  ]);
  const summary = toSummary(r);
  return {
    ...summary,
    requirements: reqs.rows.map(
      (x: Row): Requirement => ({
        kind: x.kind as Requirement["kind"],
        tree: x.tree as ReqNode,
        parseStatus: x.parse_status as ParseStatus,
        rawText: x.raw_text as string,
      }),
    ),
    unlocks: unlocks.rows.map(
      (x: Row): Unlock => ({ course: toSummary(x), kind: x.kind as string, firm: x.firm as boolean }),
    ),
    description: r.description as string,
    rawRequirementText: r.raw_requirement_text as string,
    language: (r.language as string | null) ?? null,
    campuses: r.campuses as string[],
    variants: variants.rows.map((v: Row) => ({
      pid: v.pid as string,
      catalogCourseId: v.catalog_course_id as string,
      title: v.title as string,
      credits: (v.credits as string | null) ?? null,
      language: (v.language as string | null) ?? null,
      isPrimary: v.is_primary as boolean,
    })),
    relations: relations.rows.map((x: Row) => ({
      kind: x.kind as "crosslist" | "exclusion",
      toCourse: x.to_course as string,
      toSlug: x.target_known ? courseSlug(x.to_course as string) : null,
      targetKnown: x.target_known as boolean,
      sourceText: x.source_text as string,
    })),
    facultyName: (r.faculty_name as string | null) ?? null,
    subjectName: (r.subject_name as string | null) ?? null,
    officialUrl: `https://${String(r.calendar_year)}.calendars.students.yorku.ca/academic-calendar`,
    provenance: {
      sourceUrl: r.source_url as string,
      retrievedAt: new Date(r.retrieved_at as string).toISOString(),
      calendarYear: r.calendar_year as string,
      parserVersion: r.parser_version as string,
      status: r.status as "ok" | "stale" | "quarantined" | "conflict",
    },
  };
}

export async function listFaculties(): Promise<Facet[]> {
  const r = await pool().query(
    "SELECT code, name, course_count FROM catalogue.faculty ORDER BY code",
  );
  return r.rows.map((x: Row) => ({
    code: x.code as string,
    name: (x.name as string | null) ?? null,
    courseCount: x.course_count as number,
  }));
}

export async function listSubjects(faculty?: string): Promise<SubjectFacet[]> {
  const r = await pool().query(
    `SELECT code, faculty_code, name, course_count FROM catalogue.subject
      ${faculty ? "WHERE faculty_code = $1" : ""} ORDER BY faculty_code, code`,
    faculty ? [faculty.toUpperCase()] : [],
  );
  return r.rows.map((x: Row) => ({
    code: x.code as string,
    faculty: x.faculty_code as string,
    name: (x.name as string | null) ?? null,
    courseCount: x.course_count as number,
  }));
}
