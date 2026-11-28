import Link from "next/link";
import { HeroRoute } from "@/components/HeroRoute";
import { getExampleChain, getParseReport } from "@/lib/graph";
import { catalogueReady, getCatalogueInfo, listFaculties } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function Home() {
  const ready = await catalogueReady();
  const [info, faculties, report, chain] = ready
    ? await Promise.all([getCatalogueInfo(), listFaculties(), getParseReport(), getExampleChain()])
    : [null, [], [], null];
  const byFac = new Map(report.map((r) => [r.faculty, r]));
  const withReq = report.reduce((n, r) => n + r.structured + r.partial + r.unparsed, 0);
  const readOk = report.reduce((n, r) => n + r.structured + r.partial, 0);
  const refreshed = info
    ? new Date(info.retrievedAt).toLocaleDateString("en-CA", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
    : null;
  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">Unofficial · Student-built · All York faculties</p>
          <h1>Find your route through the courses.</h1>
          <p className="lead">
            Search York undergraduate courses, read requirements the way a person would, and follow prerequisite paths
            from first year to fourth.
          </p>
          <form className="hero-search" action="/courses" role="search">
            <input name="q" type="search" placeholder={'Try "EECS 2011" or "calculus"'} aria-label="Search courses" />
            <button className="btn" type="submit">
              Search
            </button>
          </form>
          <p className="popular">Press Ctrl K anywhere to search from the keyboard.</p>
        </div>
        <HeroRoute codes={chain ?? undefined} />
      </section>

      {!ready && (
        <div className="callout warn" role="status">
          <h2>The catalogue isn&apos;t loaded yet.</h2>
          <p>
            This copy of YorkU Navigator has no course data. If you&apos;re running it yourself, load the catalogue and
            refresh.
          </p>
        </div>
      )}

      {info && (
        <div className="stats" aria-label="Catalogue facts">
          <div className="stat">
            <strong>{info.courseCount.toLocaleString()}</strong>
            <span>courses in the catalogue</span>
          </div>
          <div className="stat">
            <strong>{faculties.length}</strong>
            <span>{faculties.length === 1 ? "faculty" : "faculties"}</span>
          </div>
          <div className="stat">
            <strong>{withReq ? `${Math.round((readOk / withReq) * 100)}%` : "–"}</strong>
            <span>requirements read, fully or partly</span>
          </div>
          <div className="stat">
            <strong>{refreshed}</strong>
            <span>last refreshed</span>
          </div>
        </div>
      )}

      {ready && (
        <>
          <h2>Three ways in</h2>
          <ul className="tiles">
            <li>
              <Link className="tile big" href="/courses">
                <span className="t-title">Course directory</span>
                <span className="t-sub">Filter by faculty, subject, level and credits.</span>
              </Link>
            </li>
            <li>
              <Link className="tile big" href="/chart">
                <span className="t-title">Course chart</span>
                <span className="t-sub">Every course of a subject, layered by level.</span>
              </Link>
            </li>
            <li>
              <Link className="tile big" href="/compare">
                <span className="t-title">Compare</span>
                <span className="t-sub">Two to four courses side by side.</span>
              </Link>
            </li>
          </ul>

          <h2>Browse by faculty</h2>
          <ul className="tiles">
            {faculties.map((f) => {
              const r = byFac.get(f.code);
              const n = r ? r.structured + r.partial + r.unparsed : 0;
              return (
                <li key={f.code}>
                  <Link className="tile" href={`/courses?faculty=${f.code}`}>
                    <span className="t-code">{f.code}</span>
                    <span>{f.name ?? ""}</span>
                    <span className="t-sub">{f.courseCount.toLocaleString()} courses</span>
                    {n > 0 && r && (
                      <span className="minibar" role="img" aria-label={`${Math.round((r.structured / n) * 100)}% of requirements fully interpreted`}>
                        <i style={{ width: `${(r.structured / n) * 100}%`, background: "var(--st-ok-line)" }} />
                        <i style={{ width: `${(r.partial / n) * 100}%`, background: "var(--st-part-line)" }} />
                        <i style={{ width: `${(r.unparsed / n) * 100}%`, background: "var(--st-none-line)" }} />
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <section className="honesty">
        <h2>What we know and what we don&apos;t</h2>
        <p>
          We have the York calendar&apos;s course entries. We don&apos;t have terms, sections, instructors, ratings or
          grades. Where something is missing, we say so. <Link href="/methodology">How it works</Link>
        </p>
      </section>
    </>
  );
}
