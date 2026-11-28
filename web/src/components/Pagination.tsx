import Link from "next/link";

export function Pagination({ page, pages, href }: { page: number; pages: number; href: (p: number) => string }) {
  if (pages <= 1) return null;
  const nums = new Set([1, pages, page - 1, page, page + 1]);
  const list = [...nums].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return (
    <nav className="pager" aria-label="Pagination">
      {page > 1 ? (
        <Link href={href(page - 1)} aria-label="Previous page">
          ‹ Prev
        </Link>
      ) : (
        <span className="pg off" aria-disabled="true">
          ‹ Prev
        </span>
      )}
      {list.map((n, i) => (
        <span key={n} style={{ display: "contents" }}>
          {i > 0 && n - list[i - 1] > 1 && <span aria-hidden="true">…</span>}
          {n === page ? (
            <span className="pg" aria-current="page">
              {n}
            </span>
          ) : (
            <Link href={href(n)} aria-label={`Page ${n}`}>
              {n}
            </Link>
          )}
        </span>
      ))}
      {page < pages ? (
        <Link href={href(page + 1)} aria-label="Next page">
          Next ›
        </Link>
      ) : (
        <span className="pg off" aria-disabled="true">
          Next ›
        </span>
      )}
    </nav>
  );
}
