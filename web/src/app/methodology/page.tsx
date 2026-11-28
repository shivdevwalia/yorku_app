import type { Metadata } from "next";

export const metadata: Metadata = { title: "Methodology" };

export default function Page() {
  return (
    <div className="prose">
      <h1>Methodology</h1>

<h2>Where the data comes from</h2>
<p>Course records come from the public catalogue API that powers York&apos;s academic calendar, for one pinned calendar year. Each course page shows its source link, the date the record was retrieved, the calendar year and the parser version.</p>
<h2>How records are processed</h2>
<ul>
<li>Course codes are normalized to the form <code>FACULTY/SUBJECT NNNN</code> (for example <code>LE/EECS 2030</code>). Stray whitespace and credit or language suffixes in the source ids are removed.</li>
<li>When York lists the same code more than once (different credit weight or language), the English version is shown first and the others are linked, not merged.</li>
<li>Requirement lines (prerequisite, corequisite, exclusion, cross-list, notes) are copied verbatim. They are not interpreted, so the site does not say whether you are eligible.</li>
<li>Credit exclusions and cross-lists are extracted as links only when the text names a course code. The original line is always kept.</li>
</ul>
<h2>Checks before publishing</h2>
<p>A new build is rejected if the course count drops by more than 10%, if many previous course ids disappear, if any indexed course is missing its detail record or has a malformed id, or if records are orphaned. A rejected build never replaces the live data.</p>
<h2>Unknown is not zero</h2>
<p>If something is missing it is labelled unknown. An empty requirements section means the catalogue lists none; confirm in the official calendar.</p>

    </div>
  );
}
