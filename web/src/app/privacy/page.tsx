import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

export default function Page() {
  return (
    <div className="prose read">
      <h1>Privacy</h1>

<p>This version does not ask for an account, does not set cookies, and does not run analytics or advertising trackers.</p>
<p>Search terms you enter are sent to the server to produce results. Standard server logs (IP address, time, requested URL) may be kept by the hosting provider for operations and security.</p>
<p>If features that store data are added later (reviews, saved plans), this page will be updated first.</p>

    </div>
  );
}
