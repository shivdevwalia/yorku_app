import { guard, ok } from "@/lib/api";
import { getParseReport } from "@/lib/graph";

export const dynamic = "force-dynamic";

export async function GET() {
  const blocked = await guard();
  if (blocked) return blocked;
  return ok(await getParseReport());
}
