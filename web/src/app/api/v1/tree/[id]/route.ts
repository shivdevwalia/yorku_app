import type { NextRequest } from "next/server";
import { guard, notFound, ok } from "@/lib/api";
import { getCourseGraph } from "@/lib/graph";
import { slugToId } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const blocked = await guard();
  if (blocked) return blocked;
  const id = slugToId(decodeURIComponent((await ctx.params).id));
  const depth = Math.min(3, Math.max(1, Number(req.nextUrl.searchParams.get("depth")) || 2));
  const graph = id ? await getCourseGraph(id, depth) : null;
  return graph ? ok(graph) : notFound("course");
}
