import type { NextRequest } from "next/server";
import { guard, notFound, ok } from "@/lib/api";
import { getCourse } from "@/lib/queries";
import { slugToId } from "@/lib/types";

export const dynamic = "force-dynamic";

/** `{id}` is the URL slug (LE-EECS-2030) or the URL-encoded canonical id (LE%2FEECS%202030). */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const blocked = await guard();
  if (blocked) return blocked;
  const raw = decodeURIComponent((await ctx.params).id);
  const id = slugToId(raw) ?? (/^[A-Z]{2}\/[A-Z]{2,6} \d{4}[A-Z]?$/.test(raw) ? raw : null);
  const course = id ? await getCourse(id) : null;
  return course ? ok(course) : notFound("course");
}
