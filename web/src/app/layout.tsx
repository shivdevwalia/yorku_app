import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { CommandPalette } from "@/components/CommandPalette";
import { CompareTray } from "@/components/Compare";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getCatalogueInfo } from "@/lib/queries";

export const metadata: Metadata = {
  title: { default: "YorkU Index", template: "%s | YorkU Index" },
  description:
    "Unofficial course catalogue search for York University undergraduate courses. Not affiliated with York University.",
};

export const dynamic = "force-dynamic";

// Applies the saved theme before first paint so the page never flashes the wrong theme.
const THEME_INIT = `try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const info = await getCatalogueInfo();
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <header className="site">
          <div className="wrap bar">
            <Link className="brand" href="/">
              <span className="logo" aria-hidden="true">
                Y
              </span>
              <span>YorkU Index</span>
            </Link>
            <nav aria-label="Main">
              <Link href="/courses">Courses</Link>
              <Link href="/subjects">Subjects</Link>
              <Link href="/chart">Chart</Link>
              <Link href="/compare">Compare</Link>
            </nav>
            <div className="bar-end">
              <CommandPalette />
              <Link className="btn ghost small" href="/report">
                Report
              </Link>
              <ThemeToggle />
            </div>
          </div>
        </header>
        <div className="wrap">
          <main id="main">{children}</main>
        </div>
        <CompareTray />
        <footer className="site">
          <div className="wrap">
            <p>
              {info ? (
                <>
                  Catalogue {info.calendarYear}. Retrieved {new Date(info.retrievedAt).toISOString().slice(0, 10)} from
                  York&apos;s public academic calendar.
                </>
              ) : (
                <>Catalogue data is not loaded yet.</>
              )}{" "}
              Unofficial and not affiliated with York University. Always confirm with the official calendar.
            </p>
            <div className="links">
              <Link href="/about">About</Link>
              <Link href="/methodology">Methodology</Link>
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/disclaimer">Disclaimer</Link>
              <Link href="/report">Report a problem</Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
