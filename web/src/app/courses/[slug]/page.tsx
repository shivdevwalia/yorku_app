import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { CompareButton } from "@/components/Compare";
import { ReqView } from "@/components/ReqView";
import { RouteStrip } from "@/components/RouteStrip";
import { StatusBadge } from "@/components/StatusBadge";
import { UnknownBlock } from "@/components/UnknownBlock";
import { getCourse, listCourses } from "@/lib/queries";
import { slugToId, type ParseStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

async function load(slug: string) {
  const id = slugToId(slug);
  return id ? getCourse(id) : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = await load((await params).slug);
  return { title: c ? `${c.id}: ${c.title}` : "Course not found" };
}

export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const c = await load((await params).slug);
  if (!c) notFound();
  const exclusions = c.relations.filter((r) => r.kind === "exclusion");
  const crosslists = c.relations.filter((r) => r.kind === "crosslist");
  const altVariants = c.variants.filter((v) => !v.isPrimary);
  const prov = c.provenance;
  const refreshed = new Date(prov.retrievedAt).toLocaleDateString("en-CA", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const reportHref = `/report?page=${encodeURIComponent(`/courses/${c.slug}`)}`;
  const firmUnlocks = c.unlocks.filter((u) => u.firm);
  const looseUnlocks = c.unlocks.filter((u) => !u.firm);
  const statuses = [...new Set(c.requirements.map((r) => r.parseStatus))] as ParseStatus[];
  const overall: ParseStatus | null = !statuses.length ? null : statuses.every((s) => s === "structured") ? "structured" : statuses.every((s) => s === "unparsed") ? "unparsed" : "partial";
  const more = (await listCourses({ subject: c.subject, faculty: c.faculty })).items.filter((x) => x.id !== c.id).slice(0, 6);

  // Direct prerequisites for the route strip: course nodes at the top of structured trees.
  const direct = new Set<string>();
  const collect = (n: (typeof c.requirements)[number]["tree"]) => {
    if ("op" in n) n.children.forEach(collect);
    else if (n.type === "course" && n.resolved && n.id) direct.add(n.id);
  };
  c.requirements.filter((r) => r.kind !== "corequisite").forEach((r) => collect(r.tree));
  const beforeIds = [...direct].slice(0, 2);
  const beforeSummaries = beforeIds.map((id) => ({ id, slug: id.replace("/", "-").replace(" ", "-"), title: id }) as (typeof c.unlocks)[number]["course"]);
  const prereqNote = beforeSummaries.length === 0 && c.requirements.length > 0 ? "Prerequisites: see below" : null;

  const relList = (items: typeof exclusions) => (
    <ul className="pill-list">
      {items.map((r) => (
        <li key={`${r.kind}${r.toCourse}`}>
          {r.toSlug ? (
            <Link className="chip code" href={`/courses/${r.toSlug}`}>
              {r.toCourse}
            </Link>
          ) : (
            <span className="chip unknown" title="Not in this catalogue">
              {r.toCourse}
            </span>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <article>
      <Breadcrumb items={[{ label: "Courses", href: "/courses" }, { label: c.subject, href: `/subjects/${c.subject}` }, { label: c.id }]} />
      <header className="course-head">
        <span className="c-code">{c.id}</span>
        <h1>{c.title}</h1>
        <p style={{ marginTop: 12 }}>
          <span className="chip">{c.credits ? `${Number(c.credits)} credits` : "credits unknown"}</span>
          <span className="chip">{c.level}000-level</span>
          <span className="chip">{c.facultyName ?? c.faculty}</span>
          {c.campuses.map((x) => (
            <span className="chip" key={x}>
              {x}
            </span>
          ))}
          {overall && <StatusBadge status={overall} />}
        </p>
        <p className="fresh">
          Catalogue data refreshed {refreshed} · Unofficial · <Link href={reportHref}>Report a problem</Link>
        </p>
        <div className="actions-row">
          <CompareButton slug={c.slug} />
          <Link className="btn secondary" href={`/tree/courses/${c.slug}`}>
            Route map
          </Link>
          <a className="btn secondary" href={c.officialUrl}>
            Official calendar ↗
          </a>
        </div>
      </header>

      <RouteStrip here={c} before={beforeSummaries} after={firmUnlocks.map((u) => u.course)} prereqNote={prereqNote} treeHref={`/tree/courses/${c.slug}`} />

      <div className="course-layout">
        <div>
          {c.description && (
            <>
              <h2>Description</h2>
              <p style={{ maxWidth: "68ch" }}>{c.description}</p>
            </>
          )}

          <h2>Requirements</h2>
          {c.requirements.length > 0 ? (
            c.requirements.map((r, i) => <ReqView key={i} req={r} />)
          ) : (
            <p className="muted">
              The catalogue lists no prerequisite or corequisite text for this course. Check the{" "}
              <a href={c.officialUrl}>official calendar</a> before relying on this.
            </p>
          )}
          <p className="muted" style={{ fontSize: "var(--fs-sm)" }}>
            Requirements are read from the York calendar by software and can be wrong. Check the official calendar and your advisor before you enrol.
          </p>
          {c.rawRequirementText && (
            <details className="orig">
              <summary>All notes as published</summary>
              <p style={{ whiteSpace: "pre-wrap" }}>{c.rawRequirementText}</p>
            </details>
          )}

          <h2>Leads to</h2>
          {firmUnlocks.length === 0 && looseUnlocks.length === 0 ? (
            <p className="muted">
              No courses in our catalogue list this course in their requirements. Some rules aren&apos;t interpreted, so this may be incomplete.
            </p>
          ) : (
            <>
              <p className="muted">Courses that list {c.id} in their requirements.</p>
              <ul className="leads-grid">
                {[...firmUnlocks, ...looseUnlocks].slice(0, 12).map((u) => (
                  <li key={u.course.id + u.kind}>
                    <Link className={`tile${u.firm ? "" : " loose"}`} href={`/courses/${u.course.slug}`}>
                      <span className="t-code">{u.course.id}</span>
                      <span className="t-sub">{u.course.title}</span>
                      {!u.firm && <span className="t-sub">Mentioned loosely. The rule isn&apos;t fully interpreted.</span>}
                    </Link>
                  </li>
                ))}
              </ul>
              {c.unlocks.length > 12 && (
                <p>
                  <Link href={`/tree/courses/${c.slug}`}>See all {c.unlocks.length} in the route map</Link>
                </p>
              )}
            </>
          )}

          {exclusions.length > 0 && (
            <>
              <h2>Credit exclusions</h2>
              <p className="muted">Credit for these courses may exclude credit for this one.</p>
              {relList(exclusions)}
            </>
          )}
          {crosslists.length > 0 && (
            <>
              <h2>Also listed as</h2>
              {relList(crosslists)}
            </>
          )}
          {altVariants.length > 0 && (
            <>
              <h2>Other versions</h2>
              <p className="muted">York lists these separately (different credit weight or language). They are linked, not merged.</p>
              <ul>
                {altVariants.map((v) => (
                  <li key={v.pid}>
                    <span className="mono">{v.catalogCourseId.trim()}</span>: {v.credits ? Number(v.credits) : "credits unknown"} credits{v.language ? `, ${v.language}` : ""}
                  </li>
                ))}
              </ul>
            </>
          )}

          {more.length > 0 && (
            <>
              <h2>More in {c.subject}</h2>
              <ul className="pill-list">
                {more.map((m) => (
                  <li key={m.id}>
                    <Link className="chip code" href={`/courses/${m.slug}`} title={m.title}>
                      {m.id}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}

          <h2>Source</h2>
          <div className="provenance">
            <dl className="facts">
              <dt>Source</dt>
              <dd>
                <a href={prov.sourceUrl}>York calendar course entry ↗</a>
              </dd>
              <dt>Official calendar</dt>
              <dd>
                <a href={c.officialUrl}>{prov.calendarYear} undergraduate calendar ↗</a>
              </dd>
              <dt>Refreshed</dt>
              <dd>{refreshed}</dd>
              <dt>Requirements read by</dt>
              <dd>YorkU Navigator rule reader {prov.parserVersion}</dd>
              <dt>Something wrong?</dt>
              <dd>
                <Link href={reportHref}>Report a problem with this course</Link>
              </dd>
            </dl>
          </div>
        </div>

        <aside className="rail" aria-label="At a glance">
          <div className="glance">
            <h2 style={{ margin: "0 0 12px", fontSize: "var(--fs-lg)" }}>At a glance</h2>
            <dl className="facts">
              <dt>Credits</dt>
              <dd>{c.credits ? Number(c.credits) : "unknown"}</dd>
              <dt>Faculty</dt>
              <dd>{c.facultyName ?? c.faculty}</dd>
              <dt>Subject</dt>
              <dd>{c.subjectName ?? c.subject}</dd>
              <dt>Level</dt>
              <dd>{c.level}000</dd>
              {crosslists.length > 0 && (
                <>
                  <dt>Cross-listed</dt>
                  <dd>{crosslists.map((r) => r.toCourse).join(", ")}</dd>
                </>
              )}
            </dl>
          </div>
          <UnknownBlock title="When it's offered">
            Terms, sections and times aren&apos;t in our data yet. Check the official York timetable for what&apos;s running.
          </UnknownBlock>
          <UnknownBlock title="Instructors">Instructors aren&apos;t in our data.</UnknownBlock>
          <UnknownBlock title="Ratings and grades">We don&apos;t have ratings or grade data for this course.</UnknownBlock>
        </aside>
      </div>
    </article>
  );
}
