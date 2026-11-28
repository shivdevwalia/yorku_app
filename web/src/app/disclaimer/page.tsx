import type { Metadata } from "next";

export const metadata: Metadata = { title: "Disclaimer" };

export default function Page() {
  return (
    <div className="prose read">
      <h1>Disclaimer</h1>

<p>This is an unofficial site and is not affiliated with York University. It is not academic advice and not an eligibility checker. Requirements are shown as published and are not interpreted.</p>
<p>Terms offered, sections and instructors are not shown because they are not available in the public catalogue. Their absence does not mean a course is not offered.</p>

    </div>
  );
}
