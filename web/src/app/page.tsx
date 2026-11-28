import Link from "next/link";
import { catalogueReady, getCatalogueInfo, listFaculties } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function Home() {
  const ready = await catalogueReady();
  const info = ready ? await getCatalogueInfo() : null;
  const faculties = ready ? await listFaculties() : [];
  return (
    <>
      <section className="hero">
        <p className="eyebrow" style={{ color: "rgb(255 255 255 / 80%)" }}>
          York University, undergraduate
        </p>
        <h1>Find the right course, and what leads to it.</h1>
        <p>
          Search every undergraduate course in York&apos;s public academic calendar. See prerequisites as a
          readable tree, with York&apos;s own wording one click away.
        </p>
        <form action="/courses" role="search">
          <input name="q" type="search" placeholder="EECS 2030, calculus, ethics…" aria-label="Search courses" />
          <button type="submit">Search</button>
        </form>
        {info && (
          <div className="stats" aria-label="Catalogue size">
            <div className="stat">
              <strong>{info.courseCount.toLocaleString()}</strong>
              <span>courses</span>
            </div>
            <div className="stat">
              <strong>{faculties.length}</strong>
              <span>{faculties.length === 1 ? "faculty" : "faculties"}</span>
            </div>
            <div className="stat">
              <strong>{info.calendarYear}</strong>
              <span>calendar</span>
            </div>
          </div>
        )}
      </section>

      {!ready && (
        <p className="notice" role="status">
          The catalogue has not been loaded yet, so there is nothing to search.
        </p>
      )}

      {faculties.length > 0 && (
        <>
          <h2 style={{ marginTop: 0 }}>Browse by faculty</h2>
          <ul className="grid-links">
            {faculties.map((f) => (
              <li key={f.code}>
                <Link href={`/courses?faculty=${f.code}`}>
                  <span className="code">{f.code}</span>
                  <span>{f.name ?? ""}</span>
                  <span className="sub">{f.courseCount.toLocaleString()} courses</span>
                </Link>
              </li>
            ))}
          </ul>
          <h2>Explore</h2>
          <ul className="grid-links">
            <li>
              <Link href="/subjects">
                <span className="code">Subjects</span>
                <span className="sub">Every subject code, grouped by faculty</span>
              </Link>
            </li>
            <li>
              <Link href="/chart">
                <span className="code">Course chart</span>
                <span className="sub">How courses lead to each other, by level</span>
              </Link>
            </li>
            <li>
              <Link href="/compare">
                <span className="code">Compare</span>
                <span className="sub">Two to four courses side by side</span>
              </Link>
            </li>
          </ul>
        </>
      )}
      <p className="notice">
        Terms offered, sections, timetables and instructors are not shown. York does not publish them in a form this
        site can read, so they are unknown here, not &quot;not offered&quot;.
      </p>
    </>
  );
}
