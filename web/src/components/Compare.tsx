"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

const KEY = "compare";
const MAX = 4;

function read(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, MAX) : [];
  } catch {
    return [];
  }
}

function write(ids: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new Event("compare-change"));
}

function useCompare() {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => setIds(read());
    sync();
    window.addEventListener("compare-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("compare-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return ids;
}

export function CompareButton({ slug }: { slug: string }) {
  const ids = useCompare();
  const has = ids.includes(slug);
  const full = !has && ids.length >= MAX;
  const toggle = useCallback(() => {
    const cur = read();
    write(cur.includes(slug) ? cur.filter((x) => x !== slug) : [...cur, slug].slice(0, MAX));
  }, [slug]);
  return (
    <button
      type="button"
      className="btn secondary"
      onClick={toggle}
      disabled={full}
      aria-pressed={has}
      title={full ? `You can compare up to ${MAX} courses` : undefined}
    >
      {has ? "Remove from compare" : "Add to compare"}
    </button>
  );
}

/** Floating tray, shown only when something is selected. */
export function CompareTray() {
  const ids = useCompare();
  if (ids.length === 0) return null;
  return (
    <div className="tray" role="region" aria-label="Compare tray">
      <span>
        {ids.length} {ids.length === 1 ? "course" : "courses"} selected
      </span>
      {ids.length >= 2 ? (
        <Link className="btn" href={`/compare?ids=${ids.join(",")}`}>
          Compare
        </Link>
      ) : (
        <span className="muted">Pick at least 2</span>
      )}
      <button type="button" className="btn secondary" onClick={() => write([])}>
        Clear
      </button>
    </div>
  );
}
