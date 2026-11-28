import Link from "next/link";

export function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <ol>
        <li>
          <Link href="/">Home</Link>
        </li>
        {items.map((it, i) => (
          <li key={i} aria-current={i === items.length - 1 ? "page" : undefined}>
            {it.href && i < items.length - 1 ? <Link href={it.href}>{it.label}</Link> : it.label}
          </li>
        ))}
      </ol>
    </nav>
  );
}
