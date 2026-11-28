import type { Metadata } from "next";
import { Breadcrumb } from "@/components/Breadcrumb";
import { StatusBadge } from "@/components/StatusBadge";
import { getParseReport } from "@/lib/graph";
import { catalogueReady } from "@/lib/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Methodology" };

export default async function Methodology() {
  const report = (await catalogueReady()) ? await getParseReport() : [];
  return (
    <div className="prose read">
      <Breadcrumb items={[{ label: "Methodology" }]} />
      <h1>How YorkU Navigator works</h1>

      <h2>Where the data comes from</h2>
      <p>
        Course records come from the public catalogue API that powers York&apos;s academic calendar, for one pinned
        calendar year. Each course page shows its source link, the date the record was retrieved, the calendar year and
        the parser version.
      </p>

      <h2>How records are processed</h2>
      <ul>
        <li>
          Course codes are normalized to <code>FACULTY/SUBJECT NNNN</code> (for example <code>LE/EECS 2030</code>).
          Stray whitespace and credit or language suffixes in the source ids are removed.
        </li>
        <li>
          When York lists the same code more than once (different credit weight or language), the English version is
          shown first and the others are linked, not merged.
        </li>
        <li>
          Requirement text is split into labelled parts (prerequisite, corequisite, exclusion, cross-list, notes). The
          original text is always kept next to any interpretation.
        </li>
        <li>Credit exclusions and cross-lists are separate lists. A cross-list is not an exclusion.</li>
      </ul>

      <h2 id="interpretation">How requirements are interpreted</h2>
      <p><StatusBadge status="structured" /> <StatusBadge status="partial" /> <StatusBadge status="unparsed" /></p>
      <p>
        A rule-based parser reads course codes, <em>and</em>/<em>or</em>, lists, parentheses, minimum grades and
        permission clauses. It is deliberately cautious:
      </p>
      <ul>
        <li>If <em>and</em> and <em>or</em> are mixed with no parentheses, the rule is not interpreted. It is never guessed.</li>
        <li>Anything the parser does not understand is shown as York wrote it and labelled &quot;not interpreted&quot;.</li>
        <li>Permission and &quot;or equivalent&quot; clauses cannot be checked from data, so they are marked as such.</li>
        <li>
          Each requirement is labelled <strong>Interpreted</strong>, <strong>Partly interpreted</strong> or{" "}
          <strong>Not interpreted</strong>. Interpretation is automatic and can be wrong. No language model is used.
        </li>
        <li>
          &quot;Leads to&quot; lists are built only from interpreted rules. Courses that are merely mentioned in text
          that is not fully interpreted are listed separately and marked.
        </li>
      </ul>

      {report.length > 0 && (
        <>
          <h2 id="coverage">Interpretation coverage by faculty</h2>
          <p className="muted">
            Per course: Interpreted means every requirement of the course was fully interpreted. None means the
            catalogue lists no prerequisite or corequisite text.
          </p>
          <div className="table-scroll">
            <table className="plain">
              <thead>
                <tr>
                  <th scope="col">Faculty</th>
                  <th scope="col">Interpreted</th>
                  <th scope="col">Partly</th>
                  <th scope="col">Not</th>
                  <th scope="col">None listed</th>
                  <th scope="col">Share</th>
                </tr>
              </thead>
              <tbody>
                {report.map((r) => {
                  const withReq = r.structured + r.partial + r.unparsed;
                  const pct = (n: number) => (withReq ? (n / withReq) * 100 : 0);
                  return (
                    <tr key={r.faculty}>
                      <th scope="row">{r.faculty}</th>
                      <td>{r.structured}</td>
                      <td>{r.partial}</td>
                      <td>{r.unparsed}</td>
                      <td>{r.none}</td>
                      <td>
                        <div className="cov" role="img" aria-label={`${Math.round(pct(r.structured))}% interpreted of courses with requirements`}>
                          <i className="s" style={{ width: `${pct(r.structured)}%` }} />
                          <i className="p" style={{ width: `${pct(r.partial)}%` }} />
                          <i className="u" style={{ width: `${pct(r.unparsed)}%` }} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <h2>Checks before publishing</h2>
      <p>
        A new build is rejected if the course count drops by more than 10%, if many previous course ids disappear, if any
        indexed course is missing its detail record or has a malformed id, or if records are orphaned. A rejected build
        never replaces the live data.
      </p>

      <h2>Unknown is not zero</h2>
      <p>
        If something is missing it is labelled unknown. An empty requirements section means the catalogue lists none;
        confirm in the official calendar.
      </p>
    </div>
  );
}
