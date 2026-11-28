import type { ParseStatus } from "@/lib/types";

export const STATUS_LABEL: Record<ParseStatus, string> = {
  structured: "Interpreted",
  partial: "Partly interpreted",
  unparsed: "Not interpreted",
};

export const STATUS_HINT: Record<ParseStatus, string> = {
  structured: "We turned this requirement into a rule you can follow.",
  partial: "We understood part of this requirement. Read the original wording to be sure.",
  unparsed: "We could not turn this into a rule, so it is shown as written.",
};

function Glyph({ status }: { status: ParseStatus }) {
  if (status === "structured")
    return (
      <svg viewBox="0 0 12 12" aria-hidden="true">
        <circle cx="6" cy="6" r="5" fill="currentColor" />
      </svg>
    );
  if (status === "partial")
    return (
      <svg viewBox="0 0 12 12" aria-hidden="true">
        <circle cx="6" cy="6" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M6 1.8a4.2 4.2 0 0 0 0 8.4z" fill="currentColor" />
      </svg>
    );
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true">
      <circle cx="6" cy="6" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2 2" />
    </svg>
  );
}

export function StatusBadge({ status }: { status: ParseStatus }) {
  return (
    <span className={`status status-${status}`} title={STATUS_HINT[status]}>
      <Glyph status={status} />
      {STATUS_LABEL[status]}
    </span>
  );
}
