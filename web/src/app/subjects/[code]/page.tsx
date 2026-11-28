import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSubject } from "@/lib/graph";
import { listCourses } from "@/lib/queries";
import { PAGE_SIZE } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  return { title: `${(await params).code.toUpperCase()} courses` };
}

export default async function SubjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { code } = await params;
  if (!/^[A-Za-z]{2,6}$/.test(code)) notFound();
  const entries = await getSubject(code);
  if (entries.length === 0) notFound();
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const result = await listCourses({ subject: code.toUpperCase(), page });
  const pages = Math.max(1, Math.ceil(result.total / PAGE_SIZE));
  const main = entries[0];
  return (
    <>
      <p className="crumbs">
        <Link href="/subjects">Subjects</Link> / {main.faculty}
      </p>
      <h1>
        {main.code} <span className="muted">{main.name}</span>
      </h1>
      <p className="muted">
        {main.facultyName ?? main.faculty}. {result.total} courses.
        {entries.length > 1 && " This code is used by more than one faculty."}
      </p>
      <p>
        <Link className="btn secondary" href={`/chart?subject=${main.code}`}>
          Course chart for {main.code}
        </Link>
      </p>
      <ul className="course-list">
        {result.items.map((c) => (
          <li key={c.id}>
            <Link className="course-row" href={`/courses/${c.slug}`}>
              <span className="code">{c.id}</span>
              <span>{c.title}</span>
              <span className="meta">{c.credits ? `${c.credits} cr` : "credits unknown"}</span>
            </Link>
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <nav className="pager" aria-label="Pagination">
          {page > 1 && (
            <Link className="btn secondary" href={`?page=${page - 1}`}>
              Previous
            </Link>
          )}
          <span>
            Page {page} of {pages}
          </span>
          {page < pages && (
            <Link className="btn secondary" href={`?page=${page + 1}`}>
              Next
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
