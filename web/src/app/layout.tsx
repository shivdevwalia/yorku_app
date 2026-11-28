import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { getCatalogueInfo } from "@/lib/queries";

export const metadata: Metadata = {
  title: { default: "YorkU Index", template: "%s | YorkU Index" },
  description:
    "Unofficial course catalogue search for York University undergraduate courses. Not affiliated with York University.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const info = await getCatalogueInfo();
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <header className="site">
          <div className="wrap">
            <Link className="brand" href="/">
              YorkU Index
            </Link>
            <nav aria-label="Main">
              <Link href="/courses">Courses</Link>
              <Link href="/methodology">Methodology</Link>
              <Link href="/about">About</Link>
            </nav>
          </div>
        </header>
        <div className="wrap">
          <main id="main">{children}</main>
        </div>
        <footer className="site">
          <div className="wrap">
            <div>
              {info ? (
                <>
                  Catalogue {info.calendarYear}. Data retrieved{" "}
                  {new Date(info.retrievedAt).toISOString().slice(0, 10)} from York&apos;s public
                  academic calendar.
                </>
              ) : (
                <>Catalogue data is not loaded yet.</>
              )}{" "}
              Unofficial and not affiliated with York University. Always confirm with the official
              calendar.
            </div>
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
