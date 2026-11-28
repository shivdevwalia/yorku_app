import Link from "next/link";
import { EmptyState } from "@/components/EmptyState";

export default function NotFound() {
  return (
    <EmptyState
      title="This stop isn't on the map."
      actions={
        <>
          <Link className="btn" href="/courses">
            Browse the directory
          </Link>
          <Link className="btn secondary" href="/">
            Go home
          </Link>
        </>
      }
    >
      We couldn&apos;t find that page. The address may have a typo, or the course may have been renamed. Press Ctrl K to search.
    </EmptyState>
  );
}
