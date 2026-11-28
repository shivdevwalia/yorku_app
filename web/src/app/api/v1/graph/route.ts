import type { NextRequest } from "next/server";
import { guard, ok } from "@/lib/api";
import { getChartGraph } from "@/lib/graph";
import { parseCourseQuery } from "@/lib/params";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const blocked = await guard();
  if (blocked) return blocked;
  const q = parseCourseQuery(Object.fromEntries(req.nextUrl.searchParams));
  return ok(await getChartGraph({ faculty: q.faculty, subject: q.subject, level: q.level }));
}
