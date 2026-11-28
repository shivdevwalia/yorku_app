import { guard, ok } from "@/lib/api";
import { getCatalogueInfo } from "@/lib/queries";

export const dynamic = "force-dynamic";

/**
 * Terms. M1 is catalogue-only: no section or term-offering data exists (DEC-3 open), so we return
 * the catalogue year and say plainly that term offerings are unknown, never "not offered".
 */
export async function GET() {
  const blocked = await guard();
  if (blocked) return blocked;
  const info = await getCatalogueInfo();
  return ok({
    calendarYear: info?.calendarYear ?? null,
    terms: [],
    termOfferings: "unknown",
    note: "Terms offered and sections are not available from the catalogue source.",
  });
}
