import type { Metadata } from "next";

export const metadata: Metadata = { title: "Report a problem" };

type SP = Promise<Record<string, string | string[] | undefined>>;

/** Only same-site relative paths are echoed back, so the page cannot be used to show arbitrary links. */
function safePath(v: string | string[] | undefined): string | null {
  const s = Array.isArray(v) ? v[0] : v;
  return s && /^\/[A-Za-z0-9/_-]*$/.test(s) ? s : null;
}

export default async function Report({ searchParams }: { searchParams: SP }) {
  const page = safePath((await searchParams).page);
  const url = process.env.NEXT_PUBLIC_REPORT_URL;
  return (
    <div className="prose read">
      <h1>Report a problem</h1>
      <p>Found a wrong code, title, credit value or missing text? Compare with the official calendar first, then report it.</p>
      {page && (
        <p>
          Page: <code>{page}</code>
        </p>
      )}
      {url ? (
        <p>
          <a className="btn" href={url}>
            Open the report form
          </a>
        </p>
      ) : (
        <p className="notice" role="status">
          A reporting channel has not been set up yet. Until then, please use the official calendar as the source of truth.
        </p>
      )}
    </div>
  );
}
