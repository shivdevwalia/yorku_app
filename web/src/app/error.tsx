"use client";

import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <EmptyState
      title="Something went wrong on our side."
      actions={
        <>
          <button type="button" className="btn" onClick={reset}>
            Try again
          </button>
          <Link className="btn secondary" href="/report">
            Report a problem
          </Link>
        </>
      }
    >
      The page didn&apos;t load. Try again, and if it keeps happening, report it.
      {error.digest && <span className="mono muted" style={{ display: "block", fontSize: 12 }}>Reference {error.digest}</span>}
    </EmptyState>
  );
}
