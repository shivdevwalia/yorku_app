import type { NextRequest } from "next/server";
import { guard, ok } from "@/lib/api";
import { searchHits } from "@/lib/graph";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const blocked = await guard();
  if (blocked) return blocked;
  return ok(await searchHits(req.nextUrl.searchParams.get("q") ?? ""));
}
