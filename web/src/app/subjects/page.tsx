import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { catalogueReady, listFaculties, listSubjects } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Subjects" };

export default async function Subjects() {
  if (!(await catalogueReady())) return <p className="notice">The catalogue has not been loaded yet.</p>;
  const [faculties, subjects] = await Promise.all([listFaculties(), listSubjects()]);
  return (
    <>
      <Breadcrumb items={[{ label: "Subjects" }]} />
      <h1>Subjects</h1>
      <p className="muted">By faculty. Each code groups courses that share a prefix.</p>
      {faculties.map((f) => {
        const list = subjects.filter((s) => s.faculty === f.code);
        return (
          <section key={f.code} aria-labelledby={`f-${f.code}`}>
            <h2 id={`f-${f.code}`}>
              {f.code} <span className="muted" style={{ fontWeight: 500 }}>{f.name}</span>
            </h2>
            <ul className="tiles">
              {list.map((s) => (
                <li key={s.code}>
                  <Link className="tile" href={`/subjects/${s.code}`}>
                    <span className="t-code">{s.code}</span>
                    <span>{s.name ?? ""}</span>
                    <span className="t-sub">{s.courseCount} courses</span>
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
