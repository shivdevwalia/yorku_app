import type { Metadata } from "next";

export const metadata: Metadata = { title: "About" };

export default function Page() {
  return (
    <div className="prose read">
      <h1>About</h1>

<p>YorkU Navigator is an unofficial search tool for York University undergraduate courses. It is not affiliated with, endorsed by, or operated by York University.</p>
<p>It reads York&apos;s public academic calendar (the Kuali catalogue behind it) and shows each course with a link back to the source. Requirement text is shown exactly as published.</p>
<h2>What is not here</h2>
<p>Terms offered, class sections, timetables, exam schedules and instructors are not in the public catalogue, so this site does not show them. They are unknown here, not &quot;not offered&quot;. Course ratings and reviews do not exist yet.</p>
<h2>Project status</h2>
<p>This is an early version. The product name is a placeholder.</p>

    </div>
  );
}
