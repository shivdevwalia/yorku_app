import type { Metadata } from "next";
import Link from "next/link";
import { catalogueReady, listFaculties, listSubjects } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Subjects" };

export default async function Subjects() {
  if (!(await catalogueReady())) return <p className="notice">The catalogue has not been loaded yet.</p>;
  const [faculties, subjects] = await Promise.all([listFaculties(), listSubjects()]);
  return (
    <>
      <h1>Subjects</h1>
      <p className="muted prose">Every subject code in the catalogue, grouped by faculty.</p>
      {faculties.map((f) => {
        const list = subjects.filter((s) => s.faculty === f.code);
        return (
          <section key={f.code} aria-labelledby={`f-${f.code}`}>
            <h2 id={`f-${f.code}`}>
              {f.code} <span className="muted">{f.name}</span>
            </h2>
            <ul className="grid-links">
              {list.map((s) => (
                <li key={s.code}>
                  <Link href={`/subjects/${s.code}`}>
                    <span className="code">{s.code}</span>
                    <span>{s.name ?? ""}</span>
                    <span className="sub">{s.courseCount} courses</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
