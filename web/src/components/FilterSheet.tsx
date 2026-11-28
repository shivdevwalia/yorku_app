"use client";

import { useRef } from "react";

/** Mobile filters: a native dialog that holds the same form as the desktop sidebar. */
export function FilterSheet({ children, count }: { children: React.ReactNode; count: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="btn secondary filters-open" onClick={() => ref.current?.showModal()}>
        Filters{count > 0 ? ` (${count})` : ""}
      </button>
      <dialog ref={ref} className="sheet" aria-labelledby="sheet-title">
        <div className="sheet-head">
          <h2 id="sheet-title">Filters</h2>
          <button type="button" className="btn ghost" onClick={() => ref.current?.close()}>
            Close
          </button>
        </div>
        {children}
      </dialog>
    </>
  );
}
