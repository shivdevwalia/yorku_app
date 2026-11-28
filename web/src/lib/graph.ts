import { pool } from "./db";
import { buildWhere, toSummary } from "./queries";
import {
  courseSlug,
  type CourseSummary,
  type GraphEdge,
  type GraphNode,
  type ParseReportRow,
  type ParseStatus,
  type SearchHit,
} from "./types";

type Row = Record<string, unknown>;

// Per-course status derived from its requirement rows: structured only if all are.
const STATUS_SQL = `(SELECT CASE WHEN bool_and(parse_status = 'structured') THEN 'structured'
                                 WHEN bool_and(parse_status = 'unparsed') THEN 'unparsed' ELSE 'partial' END
                       FROM catalogue.requirement q WHERE q.course_id = c.id)`;

function toNode(x: Row): GraphNode {
  return { ...toSummary(x), parseStatus: (x.ps as ParseStatus | null) ?? "none" };
}

function toEdge(x: Row): GraphEdge {
  return {
    from: x.from_course as string,
    to: x.to_course as string,
    kind: x.kind as string,
    firm: x.firm as boolean,
  };
}

export async function searchHits(q: string, limit = 8): Promise<SearchHit[]> {
  const text = q.trim().slice(0, 100);
  if (!text) return [];
  const { sql, params, textParam } = buildWhere({ q: text });
  const rank = textParam ? `ts_rank(search, to_tsquery('english', $${textParam})) DESC,` : "";
  const r = await pool().query(
    `SELECT id, title FROM catalogue.course ${sql}
      ORDER BY (CASE WHEN id ILIKE $${params.length + 1}
                       OR (subject_code || ' ' || number) ILIKE $${params.length + 1} THEN 0 ELSE 1 END),
               ${rank} id
      LIMIT ${Math.min(limit, 20)}`,
    [...params, `${text.replace(/[%_]/g, "")}%`],
  );
  return r.rows.map((x: Row) => ({
    id: x.id as string,
    slug: courseSlug(x.id as string),
    title: x.title as string,
  }));
}

export async function getCoursesSummary(ids: string[]): Promise<CourseSummary[]> {
  if (ids.length === 0) return [];
  const r = await pool().query(
    `SELECT id, faculty_code, subject_code, number, level, title, credits
       FROM catalogue.course WHERE id = ANY($1::text[])`,
    [ids],
  );
  const byId = new Map<string, CourseSummary>(r.rows.map((x: Row) => [x.id as string, toSummary(x)]));
  return ids.map((i) => byId.get(i)).filter((x): x is CourseSummary => !!x);
}

export async function getSubject(code: string) {
  const r = await pool().query(
    `SELECT s.code, s.faculty_code, s.name, s.course_count, f.name AS faculty_name
       FROM catalogue.subject s JOIN catalogue.faculty f ON f.code = s.faculty_code
      WHERE s.code = $1 ORDER BY s.course_count DESC`,
    [code.toUpperCase()],
  );
  return r.rows.map((x: Row) => ({
    code: x.code as string,
    faculty: x.faculty_code as string,
    facultyName: (x.faculty_name as string | null) ?? null,
    name: (x.name as string | null) ?? null,
    courseCount: x.course_count as number,
  }));
}

/**
 * Local graph around one course: prerequisites up to `depth` levels back and the courses it
 * unlocks one level forward. Edges carry `firm` (structured) vs loose (mentioned in unparsed text).
 */
export async function getCourseGraph(id: string, depth = 2) {
  const nodes = new Map<string, GraphNode>();
  const edges: GraphEdge[] = [];
  const addNodes = async (ids: string[]) => {
    const missing = ids.filter((i) => !nodes.has(i));
    if (!missing.length) return;
    const r = await pool().query(
      `SELECT c.id, c.faculty_code, c.subject_code, c.number, c.level, c.title, c.credits,
              ${STATUS_SQL} AS ps
         FROM catalogue.course c WHERE c.id = ANY($1::text[])`,
      [missing],
    );
    for (const x of r.rows as Row[]) nodes.set(x.id as string, toNode(x));
  };
  await addNodes([id]);
  if (!nodes.has(id)) return null;
  let frontier = [id];
  for (let d = 0; d < depth && frontier.length; d++) {
    const r = await pool().query(
      `SELECT from_course, to_course, kind, firm FROM catalogue.course_unlock
        WHERE to_course = ANY($1::text[])`,
      [frontier],
    );
    const next: string[] = [];
    for (const x of r.rows as Row[]) {
      edges.push(toEdge(x));
      if (!nodes.has(x.from_course as string)) next.push(x.from_course as string);
    }
    await addNodes(next);
    frontier = [...new Set(next)];
  }
  const fwd = await pool().query(
    `SELECT from_course, to_course, kind, firm FROM catalogue.course_unlock WHERE from_course = $1`,
    [id],
  );
  const unlockIds = (fwd.rows as Row[]).map((x) => x.to_course as string);
  edges.push(...(fwd.rows as Row[]).map(toEdge));
  await addNodes(unlockIds);
  return { focus: id, nodes: [...nodes.values()], edges };
}

const CHART_LIMIT = 300;

/** Chart data: the whole catalogue is too big to draw, so a filter slice, capped. */
export async function getChartGraph(q: { faculty?: string; subject?: string; level?: number }) {
  const where: string[] = [];
  const params: unknown[] = [];
  if (q.faculty) where.push(`c.faculty_code = $${params.push(q.faculty)}`);
  if (q.subject) where.push(`c.subject_code = $${params.push(q.subject)}`);
  if (q.level) where.push(`c.level = $${params.push(q.level)}`);
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const total = await pool().query(`SELECT count(*)::int AS n FROM catalogue.course c ${w}`, params);
  const nodesRes = await pool().query(
    `SELECT c.id, c.faculty_code, c.subject_code, c.number, c.level, c.title, c.credits,
            ${STATUS_SQL} AS ps
       FROM catalogue.course c ${w} ORDER BY c.id LIMIT ${CHART_LIMIT}`,
    params,
  );
  const nodes = (nodesRes.rows as Row[]).map(toNode);
  const ids = nodes.map((n) => n.id);
  const edgesRes = ids.length
    ? await pool().query(
        `SELECT from_course, to_course, kind, firm FROM catalogue.course_unlock
          WHERE from_course = ANY($1::text[]) AND to_course = ANY($1::text[]) AND kind <> 'corequisite'`,
        [ids],
      )
    : { rows: [] as Row[] };
  return {
    nodes,
    edges: (edgesRes.rows as Row[]).map(toEdge),
    total: total.rows[0].n as number,
    limit: CHART_LIMIT,
  };
}

/** Per-faculty parse quality (M2-10). `none` = courses with no requirement text at all. */
export async function getParseReport(): Promise<ParseReportRow[]> {
  const r = await pool().query(
    `SELECT faculty_code AS faculty,
            count(*) FILTER (WHERE s = 'structured')::int AS structured,
            count(*) FILTER (WHERE s = 'partial')::int AS partial,
            count(*) FILTER (WHERE s = 'unparsed')::int AS unparsed,
            count(*) FILTER (WHERE s IS NULL)::int AS none
       FROM (SELECT c.faculty_code, ${STATUS_SQL} AS s FROM catalogue.course c) t
      GROUP BY faculty_code ORDER BY faculty_code`,
  );
  return r.rows as ParseReportRow[];
}

/** One real five-course prerequisite chain, for the home page illustration. null if none exists. */
export async function getExampleChain(): Promise<string[] | null> {
  try {
    const r = await pool().query(
      `SELECT a.from_course AS c1, a.to_course AS c2, b.to_course AS c3, c.to_course AS c4, d.to_course AS c5
         FROM catalogue.course_unlock a
         JOIN catalogue.course_unlock b ON b.from_course = a.to_course AND b.firm AND b.kind = 'prerequisite'
         JOIN catalogue.course_unlock c ON c.from_course = b.to_course AND c.firm AND c.kind = 'prerequisite'
         JOIN catalogue.course_unlock d ON d.from_course = c.to_course AND d.firm AND d.kind = 'prerequisite'
        WHERE a.firm AND a.kind = 'prerequisite'
          AND a.from_course < a.to_course
        ORDER BY a.from_course, a.to_course LIMIT 1`,
    );
    if (!r.rows.length) return null;
    const x = r.rows[0] as Record<string, string>;
    return [x.c1, x.c2, x.c3, x.c4, x.c5];
  } catch {
    return null;
  }
}
