import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/Breadcrumb";
import { GraphLegend, TreeGraph, TreeText } from "@/components/TreeGraph";
import { getCourseGraph } from "@/lib/graph";
import { slugToId } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const id = slugToId((await params).slug);
  return { title: id ? `Route map: ${id}` : "Route map" };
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
      <Breadcrumb items={[{ label: "Courses", href: "/courses" }, { label: id, href: `/courses/${slug}` }, { label: "Route map" }]} />
      <h1>Route map: {id}</h1>
      <p className="muted">
        {focus.title}. Prerequisites to the left, courses it opens to the right. A map of what the calendar says, not an eligibility check.
      </p>
      <div className="controls">
        <nav className="seg" aria-label="Depth">
          {[1, 2, 3].map((d) => (
            <Link key={d} href={`?depth=${d}`} aria-current={d === depth}>
              {d} {d === 1 ? "level" : "levels"} back
            </Link>
          ))}
        </nav>
        <Link href={`/courses/${slug}`}>Open course page</Link>
      </div>
      <GraphLegend />
      <TreeGraph focus={graph.focus} nodes={graph.nodes} edges={graph.edges} />
      <TreeText focus={graph.focus} nodes={graph.nodes} edges={graph.edges} />
    </>
  );
}
