import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { CourseRow } from "@/components/CourseRow";
import { Pagination } from "@/components/Pagination";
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
      <Breadcrumb items={[{ label: "Subjects", href: "/subjects" }, { label: main.code }]} />
      <p className="eyebrow">{main.facultyName ?? main.faculty}</p>
      <h1>{main.name ?? main.code}</h1>
      <p className="muted">
        <span className="mono">{main.code}</span> · {result.total} courses.
        {entries.length > 1 && " This code is used by more than one faculty."}
      </p>
      <p>
        <Link className="btn secondary" href={`/chart?subject=${main.code}`}>
          Course chart for {main.code}
        </Link>
      </p>
      <ul className="course-list">
        {result.items.map((c) => (
          <CourseRow key={c.id} c={c} />
        ))}
      </ul>
      <Pagination page={page} pages={pages} href={(p) => `?page=${p}`} />
    </>
  );
}
