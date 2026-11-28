import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TreeGraph, TreeText } from "@/components/TreeGraph";
import { getCourseGraph } from "@/lib/graph";
import { slugToId } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const id = slugToId((await params).slug);
  return { title: id ? `${id} tree` : "Course tree" };
}

export default async function TreePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ depth?: string }>;
}) {
  const { slug } = await params;
  const id = slugToId(slug);
  if (!id) notFound();
  const depth = Math.min(3, Math.max(1, Number((await searchParams).depth) || 2));
  const graph = await getCourseGraph(id, depth);
  if (!graph) notFound();
  const focus = graph.nodes.find((n) => n.id === id)!;
  return (
    <>
      <p className="crumbs">
        <Link href="/courses">Courses</Link> / <Link href={`/courses/${slug}`}>{id}</Link> / Tree
      </p>
      <h1>
        {id} <span className="muted">{focus.title}</span>
      </h1>
      <p className="muted prose">
        Courses that come before on the left, courses that list this one on the right. This is a map of what the
        catalogue says, not an eligibility check.
      </p>
      <nav className="actions-row" aria-label="Tree depth">
        {[1, 2, 3].map((d) => (
          <Link key={d} className={d === depth ? "btn" : "btn secondary"} href={`?depth=${d}`} aria-current={d === depth}>
            {d} {d === 1 ? "level" : "levels"} back
          </Link>
        ))}
      </nav>
      <div className="legend" aria-hidden="true">
        <span>Solid line: structured requirement</span>
        <span>Dashed line: only mentioned in text that is not fully interpreted</span>
        <span>Dashed box: this course has requirements that are not fully interpreted</span>
      </div>
      <TreeGraph focus={graph.focus} nodes={graph.nodes} edges={graph.edges} />
      <TreeText focus={graph.focus} nodes={graph.nodes} edges={graph.edges} />
    </>
  );
}
