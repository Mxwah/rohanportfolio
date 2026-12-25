import * as owl from "ascii.rest/pieces/owl";
import { Reveal } from "../layout/Reveal";
import { ART_COLORS } from "../ascii/AsciiPiece";
import { FactRows, type FactRow } from "../ui/FactRows";

// Resume projects with nothing to interact with on the page. Anything playable
// (simulator, macro, Mont AI) is its own act instead.

const ROWS: FactRow[] = [
  {
    big: "$8.1B",
    small: "enterprise value",
    org: "Timken (NYSE: TKR) DCF Valuation",
    detail:
      "Five-year unlevered DCF in Excel at a 9.2% WACC. Every input sourced to a filing or document, FY2026 tied to management guidance, stress-tested across bear, base and bull cases.",
  },
  {
    big: "1%",
    small: "equity at risk per trade",
    org: "Autonomous LLM Trading Agent",
    detail:
      "Long/short equity on Alpaca paper trading, in Python. Signals pick the trades; a Claude analyst can only shrink or veto them.",
    art: owl,
    artColor: ART_COLORS.amber,
  },
  {
    big: "RPM",
    small: "in progress",
    org: "CFA Research Challenge, University of Akron team",
    detail:
      "Valuation and buy/hold/sell call on RPM International (NYSE: RPM). 10-page report and 10-minute presentation due March 2027.",
  },
];

export function Projects() {
  return (
    <section
      id="projects"
      className="relative mx-auto w-full max-w-shell px-6 py-14 sm:py-24 sm:px-8"
      style={{ zIndex: "var(--z-content)" as unknown as number }}
    >
      <Reveal>
        <h2 className="text-[clamp(2rem,4vw,3rem)] font-bold text-ink">Projects</h2>
      </Reveal>
      <FactRows rows={ROWS} />
    </section>
  );
}
