import type { NextRequest } from "next/server";
import { guard, ok } from "@/lib/api";
import { listFaculties, listSubjects } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const blocked = await guard();
  if (blocked) return blocked;
  const faculty = req.nextUrl.searchParams.get("faculty") ?? undefined;
  const valid = faculty && /^[A-Za-z]{2}$/.test(faculty) ? faculty : undefined;
  return ok({ faculties: await listFaculties(), subjects: await listSubjects(valid) });
}
