import { NextResponse } from "next/server";
import { catalogueReady, getCatalogueInfo } from "./queries";

/** Wrap a payload with freshness info (spec: every data block carries provenance / lastUpdated). */
export async function ok<T>(data: T): Promise<NextResponse> {
  const info = await getCatalogueInfo();
  return NextResponse.json({
    data,
    lastUpdated: info?.retrievedAt ?? null,
    calendarYear: info?.calendarYear ?? null,
  });
}

export function notReady(): NextResponse {
  return NextResponse.json({ error: "catalogue not loaded" }, { status: 503 });
}

export function notFound(what: string): NextResponse {
  return NextResponse.json({ error: `${what} not found` }, { status: 404 });
}

export async function guard(): Promise<NextResponse | null> {
  return (await catalogueReady()) ? null : notReady();
}
