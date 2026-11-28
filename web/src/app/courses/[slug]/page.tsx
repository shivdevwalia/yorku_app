import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CompareButton } from "@/components/Compare";
import { ReqView } from "@/components/ReqView";
import { getCourse, listCourses } from "@/lib/queries";
import { slugToId } from "@/lib/types";

export const dynamic = "force-dynamic";

async function load(slug: string) {
  const id = slugToId(slug);
  return id ? getCourse(id) : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = await load((await params).slug);
  return { title: c ? `${c.id} ${c.title}` : "Course not found" };
}

export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const c = await load((await params).slug);
  if (!c) notFound();
  const exclusions = c.relations.filter((r) => r.kind === "exclusion");
  const crosslists = c.relations.filter((r) => r.kind === "crosslist");
  const altVariants = c.variants.filter((v) => !v.isPrimary);
  const prov = c.provenance;
  const reportHref = `/report?page=${encodeURIComponent(`/courses/${c.slug}`)}`;
  const firmUnlocks = c.unlocks.filter((u) => u.firm);
  const looseUnlocks = c.unlocks.filter((u) => !u.firm);
  const more = (await listCourses({ subject: c.subject, faculty: c.faculty })).items
    .filter((x) => x.id !== c.id)
    .slice(0, 6);

  const relList = (items: typeof exclusions) => (
    <ul className="pill-list">
      {items.map((r) => (
        <li key={`${r.kind}${r.toCourse}`}>
          {r.toSlug ? (
            <Link href={`/courses/${r.toSlug}`}>{r.toCourse}</Link>
          ) : (
            <span className="badge" title="Not in this catalogue">
              {r.toCourse}
            </span>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <article>
      <p className="crumbs">
        <Link href="/courses">Courses</Link> / <Link href={`/courses?faculty=${c.faculty}`}>{c.faculty}</Link> /{" "}
        <Link href={`/subjects/${c.subject}`}>{c.subject}</Link>
      </p>
      <header className="course-head">
        <p className="eyebrow">{c.facultyName ?? c.faculty}</p>
        <h1>
          {c.id} {c.title}
        </h1>
        <p>
          <span className="badge">{c.credits ? `${c.credits} credits` : "credits unknown"}</span>
          <span className="badge">Level {c.level}000</span>
          {c.campuses.map((x) => (
            <span className="badge" key={x}>
              {x}
            </span>
          ))}
          {c.subjectName && <span className="badge">{c.subjectName}</span>}
        </p>
        <div className="actions-row">
          <CompareButton slug={c.slug} />
          <Link className="btn secondary" href={`/tree/courses/${c.slug}`}>
            Prerequisite tree
          </Link>
          <a className="btn secondary" href={c.officialUrl}>
            Official calendar
          </a>
        </div>
      </header>

      {c.description && (
        <>
          <h2>Description</h2>
          <p className="prose">{c.description}</p>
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
      <p className="muted">
        Interpretation is automatic and can be wrong. It does not tell you whether you are eligible. Anything marked
        &quot;not interpreted&quot; is shown exactly as York wrote it.
      </p>
      {c.rawRequirementText && (
        <details className="card orig">
          <summary>All notes as published</summary>
          <pre>{c.rawRequirementText}</pre>
        </details>
      )}

      <h2>Leads to</h2>
      {firmUnlocks.length === 0 && looseUnlocks.length === 0 ? (
        <p className="muted">
          No course lists this one as a requirement. This may be incomplete, because some rules are not interpreted.
        </p>
      ) : (
        <>
          <ul className="pill-list">
            {firmUnlocks.map((u) => (
              <li key={u.course.id + u.kind}>
                <Link href={`/courses/${u.course.slug}`} title={u.course.title}>
                  {u.course.id}
                </Link>
              </li>
            ))}
          </ul>
          {looseUnlocks.length > 0 && (
            <>
              <p className="muted">Also mentioned in requirement text that is not fully interpreted:</p>
              <ul className="pill-list">
                {looseUnlocks.map((u) => (
                  <li key={u.course.id + u.kind}>
                    <Link href={`/courses/${u.course.slug}`} title={u.course.title}>
                      {u.course.id}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          <p>
            <Link href={`/tree/courses/${c.slug}`}>See the full tree</Link>
          </p>
        </>
      )}

      {exclusions.length > 0 && (
        <>
          <h2>Credit exclusions</h2>
          <p className="muted">Taking one of these may mean you do not receive credit for both.</p>
          {relList(exclusions)}
        </>
      )}
      {crosslists.length > 0 && (
        <>
          <h2>Cross-listed courses</h2>
          {relList(crosslists)}
        </>
      )}
      {altVariants.length > 0 && (
        <>
          <h2>Other versions of this course code</h2>
          <p className="muted">York lists these separately (different credit weight or language). They are linked, not merged.</p>
          <ul>
            {altVariants.map((v) => (
              <li key={v.pid}>
                {v.catalogCourseId.trim()}: {v.credits ?? "credits unknown"} credits{v.language ? `, ${v.language}` : ""}
              </li>
            ))}
          </ul>
        </>
      )}

      <h2>Offerings</h2>
      <p className="muted">Terms offered and sections are unknown here. They are not published in the catalogue.</p>

      {more.length > 0 && (
        <>
          <h2>More in {c.subject}</h2>
          <ul className="pill-list">
            {more.map((m) => (
              <li key={m.id}>
                <Link href={`/courses/${m.slug}`} title={m.title}>
                  {m.id}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <h2>Source</h2>
      <dl className="meta card">
        <dt>Source</dt>
        <dd>
          <a href={prov.sourceUrl}>York Kuali catalogue record</a>
        </dd>
        <dt>Official calendar</dt>
        <dd>
          <a href={c.officialUrl}>{prov.calendarYear} academic calendar</a>
        </dd>
        <dt>Retrieved</dt>
        <dd>{prov.retrievedAt.slice(0, 10)}</dd>
        <dt>Parser version</dt>
        <dd>{prov.parserVersion}</dd>
        <dt>Status</dt>
        <dd>{prov.status}</dd>
      </dl>
      <p>
        <Link className="btn secondary" href={reportHref}>
          Report a problem with this page
        </Link>
      </p>
    </article>
  );
}
