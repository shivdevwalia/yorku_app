import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCourse } from "@/lib/queries";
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

  const relList = (items: typeof exclusions) => (
    <ul>
      {items.map((r) => (
        <li key={`${r.kind}${r.toCourse}`}>
          {r.toSlug ? <Link href={`/courses/${r.toSlug}`}>{r.toCourse}</Link> : <>{r.toCourse}</>}
          {!r.targetKnown && <span className="muted"> (not in this catalogue)</span>}
        </li>
      ))}
    </ul>
  );

  return (
    <article>
      <p className="muted">
        <Link href="/courses">Courses</Link> / <Link href={`/courses?faculty=${c.faculty}`}>{c.faculty}</Link> /{" "}
        <Link href={`/courses?subject=${c.subject}`}>{c.subject}</Link>
      </p>
      <h1>
        {c.id} {c.title}
      </h1>
      <p>
        <span className="badge">{c.credits ? `${c.credits} credits` : "credits unknown"}</span>{" "}
        <span className="badge">Level {c.level}000</span>
        {c.campuses.length > 0 && <span className="badge"> {c.campuses.join(", ")}</span>}
      </p>

      {c.description && (
        <>
          <h2>Description</h2>
          <p className="prose">{c.description}</p>
        </>
      )}

      <h2>Requirements and notes (as published)</h2>
      {c.rawRequirementText ? (
        <div className="card">
          <pre>{c.rawRequirementText}</pre>
        </div>
      ) : (
        <p className="muted">
          The catalogue lists no prerequisite, exclusion or note text for this course. Check the{" "}
          <a href={c.officialUrl}>official calendar</a> before relying on this.
        </p>
      )}
      <p className="muted">
        This text is not interpreted by this site. It does not tell you whether you are eligible.
      </p>

      {exclusions.length > 0 && (
        <>
          <h2>Credit exclusions</h2>
          <p className="muted">Taking one of these means you may not receive credit for both.</p>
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
          <p className="muted">
            York lists these separately (different credit weight or language). They are linked, not merged.
          </p>
          <ul>
            {altVariants.map((v) => (
              <li key={v.pid}>
                {v.catalogCourseId.trim()}: {v.credits ?? "credits unknown"} credits
                {v.language ? `, ${v.language}` : ""}
              </li>
            ))}
          </ul>
        </>
      )}

      <h2>Offerings</h2>
      <p className="muted">
        Terms offered and sections are unknown here. They are not published in the catalogue.
      </p>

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
        <dt>Calendar year</dt>
        <dd>{prov.calendarYear}</dd>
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
