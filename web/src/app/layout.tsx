import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { CommandPalette } from "@/components/CommandPalette";
import { CompareTray } from "@/components/Compare";
import { Logo } from "@/components/Logo";
import { NavLinks } from "@/components/NavLinks";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getCatalogueInfo } from "@/lib/queries";

export const metadata: Metadata = {
  title: { default: "YorkU Navigator: course routes for York University", template: "%s | YorkU Navigator" },
  description:
    "An unofficial, student-built guide to York University courses, requirements and prerequisite paths.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F6F4EF" },
    { media: "(prefers-color-scheme: dark)", color: "#0C141B" },
  ],
};

export const dynamic = "force-dynamic";

// Applies the saved theme before first paint so the page never flashes the wrong theme.
const THEME_INIT = `try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const info = await getCatalogueInfo();
  const refreshed = info
    ? new Date(info.retrievedAt).toLocaleDateString("en-CA", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
    : null;
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <header className="site-header">
          <div className="page bar">
            <Link className="brand" href="/" aria-label="YorkU Navigator, home">
              <Logo />
              <span className="brand-word">
                <span className="brand-a">YorkU</span> <span className="brand-b">Navigator</span>
              </span>
            </Link>
            <nav className="nav-main" aria-label="Main">
              <NavLinks />
            </nav>
            <div className="bar-end">
              <CommandPalette />
              <Link className="btn ghost small report-link" href="/report">
                Report
              </Link>
              <ThemeToggle />
              <details className="menu">
                <summary className="icon-btn" aria-label="Menu">
                  <span aria-hidden="true">☰</span>
                </summary>
                <nav className="menu-panel" aria-label="Menu">
                  <NavLinks menu />
                </nav>
              </details>
            </div>
          </div>
        </header>
        <div className="page">
          <main id="main">{children}</main>
        </div>
        <CompareTray />
        <footer className="site-footer">
          <div className="page">
            <svg className="route-motif" viewBox="0 0 1000 24" preserveAspectRatio="none" aria-hidden="true">
              <line x1="0" y1="12" x2="1000" y2="12" stroke="var(--border-strong)" strokeWidth="1" strokeDasharray="4 5" />
              <circle cx="80" cy="12" r="4" fill="var(--surface)" stroke="var(--border-strong)" />
              <circle cx="520" cy="12" r="4" fill="var(--surface)" stroke="var(--border-strong)" />
              <circle cx="910" cy="12" r="5" fill="var(--accent-bright)" />
            </svg>
            <div className="footer-grid">
              <div className="wide">
                <p>
                  <strong>YorkU Navigator</strong> is an unofficial project made by students. It is not affiliated with,
                  endorsed by, or operated by York University. Course information comes from the public York calendar and
                  may be incomplete or out of date. Always confirm with the official calendar and your academic advisor.
                </p>
              </div>
              <div>
                <h2>Explore</h2>
                <ul>
                  <li><Link href="/courses">Courses</Link></li>
                  <li><Link href="/chart">Course chart</Link></li>
                  <li><Link href="/subjects">Subjects</Link></li>
                  <li><Link href="/compare">Compare</Link></li>
                </ul>
              </div>
              <div>
                <h2>About</h2>
                <ul>
                  <li><Link href="/about">About</Link></li>
                  <li><Link href="/methodology">Methodology</Link></li>
                  <li><Link href="/report">Report a problem</Link></li>
                </ul>
              </div>
              <div>
                <h2>Legal</h2>
                <ul>
                  <li><Link href="/privacy">Privacy</Link></li>
                  <li><Link href="/terms">Terms</Link></li>
                  <li><Link href="/disclaimer">Disclaimer</Link></li>
                </ul>
              </div>
            </div>
            <p className="footer-note">
              {refreshed ? `Catalogue ${info?.calendarYear}. Data refreshed ${refreshed}.` : "Catalogue data is not loaded yet."}
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
