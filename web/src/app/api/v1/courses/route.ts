import type { NextRequest } from "next/server";
import { guard, ok } from "@/lib/api";
import { parseCourseQuery } from "@/lib/params";
import { listCourses } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const blocked = await guard();
  if (blocked) return blocked;
  const q = parseCourseQuery(Object.fromEntries(req.nextUrl.searchParams));
  return ok(await listCourses(q));
}
