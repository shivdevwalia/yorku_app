import Link from "next/link";
import { catalogueReady, getCatalogueInfo, listFaculties } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function Home() {
  const ready = await catalogueReady();
  const info = ready ? await getCatalogueInfo() : null;
  const faculties = ready ? await listFaculties() : [];
  return (
    <>
      <h1>York University undergraduate courses</h1>
      <p className="prose muted">
        Search every undergraduate course in York&apos;s public academic calendar. Unofficial: this
        site reads the calendar and links back to it. Requirement text is shown exactly as York
        publishes it.
      </p>
      {!ready && (
        <p className="notice" role="status">
          The catalogue has not been loaded yet, so there is nothing to search.
        </p>
      )}
      <form action="/courses" role="search" className="filters">
        <label className="search">
          Search by code, title or keyword
          <input name="q" type="search" placeholder="e.g. EECS 2030, calculus" />
        </label>
        <button type="submit">Search courses</button>
      </form>
      {info && (
        <p className="muted">
          {info.courseCount.toLocaleString()} courses in the {info.calendarYear} calendar.
        </p>
      )}
      {faculties.length > 0 && (
        <>
          <h2>Browse by faculty</h2>
          <ul className="grid-links">
            {faculties.map((f) => (
              <li key={f.code}>
                <Link href={`/courses?faculty=${f.code}`}>
                  <strong>{f.code}</strong> {f.name ?? ""}
                  <br />
                  <span className="muted">{f.courseCount.toLocaleString()} courses</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="notice">
        Terms offered, sections, timetables and instructors are not shown. York does not publish
        them in a form this site can read, so they are unknown here, not &quot;not offered&quot;.
      </p>
    </>
  );
}
