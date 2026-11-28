"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { SearchHit } from "@/lib/types";

export function CommandPalette() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(false);

  const open = useCallback(() => {
    dialog.current?.showModal();
    input.current?.focus();
  }, []);
  const close = useCallback(() => dialog.current?.close(), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    const text = q.trim();
    if (!text) return;
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/v1/search?q=${encodeURIComponent(text)}`, { signal: ctl.signal });
        const json = await res.json();
        setHits(json.data ?? []);
        setActive(0);
      } catch {
        /* aborted or offline: keep the previous hits */
      } finally {
        setLoading(false);
      }
    }, 150);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [q]);

  const go = (path: string) => {
    close();
    setQ("");
    setHits([]);
    router.push(path);
  };

  const shown = q.trim() ? hits : [];

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, Math.max(shown.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (shown[active]) go(`/courses/${shown[active].slug}`);
      else if (q.trim()) go(`/courses?q=${encodeURIComponent(q.trim())}`);
    }
  };

  return (
    <>
      <button type="button" className="search-btn" onClick={open} aria-label="Search courses (Ctrl or Command K)">
        <span aria-hidden="true">⌕</span>
        <span className="search-btn-text">Search courses</span>
        <kbd aria-hidden="true">Ctrl K</kbd>
      </button>
      <dialog
        ref={dialog}
        className="palette"
        aria-label="Search courses"
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
      >
        <div className="palette-box">
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKeyDown}
            type="search"
            placeholder="Course code, title or keyword"
            aria-label="Search courses"
            role="combobox"
            aria-expanded={shown.length > 0}
            aria-controls="palette-list"
            aria-activedescendant={shown[active] ? `hit-${active}` : undefined}
            autoComplete="off"
          />
          <ul id="palette-list" role="listbox">
            {shown.map((h, i) => (
              <li
                key={h.id}
                id={`hit-${i}`}
                role="option"
                aria-selected={i === active}
                className={i === active ? "active" : ""}
                onMouseEnter={() => setActive(i)}
                onClick={() => go(`/courses/${h.slug}`)}
              >
                <strong>{h.id}</strong> <span>{h.title}</span>
              </li>
            ))}
          </ul>
          <p className="palette-foot muted" aria-live="polite">
            {loading ? "Searching…" : q.trim() && shown.length === 0 ? "No matches." : "Enter opens a course. Esc closes."}
          </p>
        </div>
      </dialog>
    </>
  );
}
