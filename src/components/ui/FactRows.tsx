import type { Piece } from "ascii.rest";
import { Reveal } from "../layout/Reveal";
import { AsciiPiece } from "../ascii/AsciiPiece";

// Baseline-rule rows, shared by Projects and Leadership: the defining fact set
// huge in the display face, seated on a hairline, with the name and one line
// of context at the rule's right. Same composition as the experience spreads,
// smaller scale.

export interface FactRow {
  big: string;
  small: string;
  org: string;
  detail: string;
  // ASCII piece seated on the rule between the figure and the text.
  art?: Piece;
  artColor?: string;
}

export function FactRows({ rows }: { rows: FactRow[] }) {
  return (
    <div className="relative mt-4">
      {rows.map((r, i) => (
        <Reveal key={r.org} delay={i * 70}>
          <div className="flex flex-col gap-3 border-b border-line pb-3 pt-10 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div
              className={`font-display text-[clamp(2.6rem,7vw,4.8rem)] font-extrabold leading-[0.88] tracking-tight text-ink ${r.art ? "lg:shrink-0 lg:whitespace-nowrap" : ""}`}
            >
              {r.big}
              <span className="ml-3 text-[0.34em] font-semibold text-ink-2">{r.small}</span>
            </div>
            {r.art ? (
              <AsciiPiece piece={r.art} color={r.artColor} className="order-first self-start text-[6px] sm:hidden lg:order-none lg:block lg:shrink-0 lg:self-end lg:text-[7px]" />
            ) : null}
            <div className="max-w-md sm:text-right">
              <div className="font-semibold text-ink">{r.org}</div>
              <div className="mt-1 text-[13px] leading-relaxed text-ink-2">{r.detail}</div>
            </div>
          </div>
        </Reveal>
      ))}
    </div>
  );
}
