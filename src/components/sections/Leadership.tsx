import { Reveal } from "../layout/Reveal";
import { FactRows, type FactRow } from "../ui/FactRows";

// Campus leadership in the shared baseline-rule rows. ARIA is deliberately
// absent; it has its own act.

const ROWS: FactRow[] = [
  {
    big: "$120K",
    small: "annual funds",
    org: "Phi Delta Theta, Treasurer",
    detail: "Budget, dues and vendor payments, with an automated Excel system for reminders and delinquency tracking.",
  },
  {
    big: "1",
    small: "of 12",
    org: "University of Akron Ambassadors",
    detail: "Ambassador. 20% acceptance, alumni and stakeholder engagement.",
  },
  {
    big: "24–26",
    small: "students per cohort",
    org: "College of Business, Teaching Assistant",
    detail: "Designed and teach a weekly career-development curriculum: LinkedIn, resumes, interviews, internship search.",
  },
  {
    big: "60",
    small: "applicants",
    org: "College of Business Dean's Team",
    detail: "Selected from the full pool. Outreach with College of Business leadership.",
  },
  {
    big: "VP",
    small: "Pledge Education",
    org: "Delta Sigma Pi, professional business fraternity",
    detail: "Elected to lead onboarding and education for 20 new members.",
  },
];

export function Leadership() {
  return (
    <section
      id="leadership"
      className="relative mx-auto w-full max-w-shell px-6 py-14 sm:py-24 sm:px-8"
      style={{ zIndex: "var(--z-content)" as unknown as number }}
    >
      <Reveal>
        <div className="flex items-baseline justify-between">
          <h2 className="text-[clamp(2rem,4vw,3rem)] font-bold text-ink">Campus leadership</h2>
          <span className="tnum text-[13px] text-ink-2">2026–27</span>
        </div>
      </Reveal>

      <FactRows rows={ROWS} />
    </section>
  );
}
