import { useEffect } from "react";
import { Link } from "react-router-dom";
import { setHeroCurve } from "../../lib/field-link";
import { fmtMoney, fmtMultiple, fmtPct } from "../../lib/format";
import { CountUp } from "./CountUp";
import { useTimkenModel } from "./useTimkenModel";

// The signature act. The name rides high, the river owns the center of the
// viewport unobstructed, and the model is a terminal-style instrument bar
// docked at the bottom: three outputs and four sliders in a strip. There is no
// chart here on purpose: the river IS the chart (its course follows the live
// FCF curve via field-link); the bar chart lives on /dcf with the full table.

function Output({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wide text-ink-3">{label}</div>
      <div className="mt-1 font-mono text-xl text-ink sm:text-2xl">{children}</div>
    </div>
  );
}

export function DcfHero() {
  const { result, sliders, isBase } = useTimkenModel();

  // Feed the river: its course follows this curve.
  useEffect(() => {
    setHeroCurve(result.years.map((y) => y.fcf));
  }, [result]);

  return (
    <section
      id="model"
      className="relative flex min-h-[100svh] flex-col justify-between px-6 pb-10 pt-28 sm:px-8"
      style={{ zIndex: "var(--z-content)" as unknown as number }}
    >
      {/* Legibility scrims: dark feathered bands where text sits, so the name
          and the instrument bar always read over the river's brightest crest.
          Functional contrast, not decoration. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[38%]"
        style={{ background: "linear-gradient(to bottom, rgba(11,11,13,0.85) 20%, rgba(11,11,13,0))" }}
      />
      {/* The band above fades out right where the intro line sits, and the
          river's crest can rise into it on the right. A feathered ellipse
          seated on the name and intro keeps them readable at any crest height. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 42% at 24% 24%, rgba(11,11,13,0.9) 0%, rgba(11,11,13,0.55) 55%, rgba(11,11,13,0) 85%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[68%] sm:h-[46%]"
        style={{ background: "linear-gradient(to top, rgba(11,11,13,0.92) 40%, rgba(11,11,13,0))" }}
      />

      {/* Top: the name. The river flows beneath, unobstructed. */}
      <div className="relative mx-auto w-full max-w-shell">
        <h1 className="text-[clamp(2.8rem,8vw,5.5rem)] font-extrabold leading-[0.98] text-ink">
          Rohan Dhruv
        </h1>
        <p className="mt-5 max-w-md text-balance text-lg text-ink-2">
          Incoming Finance &amp; Accounting intern at Timken.
          <br />
          Sophomore at the University of Akron.
        </p>
      </div>

      {/* Bottom: the instrument bar. */}
      <div className="relative mx-auto w-full max-w-shell">
        <div className="border-t border-line pt-5">
          <p className="mb-4 text-[13px] text-ink-2">
            My Timken (NYSE: TKR) DCF, {isBase ? "December 2026" : "your assumptions"}
          </p>
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
            <div className="flex flex-wrap gap-x-8 gap-y-4 sm:gap-x-10">
              <Output label="EV">
                {result.valid ? <CountUp value={result.enterpriseValue} format={fmtMoney} /> : "n/a"}
              </Output>
              <Output label="Exit multiple">
                {result.valid ? <CountUp value={result.exitMultiple} format={fmtMultiple} /> : "n/a"}
              </Output>
              <Output label="Terminal %">
                {result.valid ? <CountUp value={result.terminalPct} format={fmtPct} /> : "n/a"}
              </Output>
            </div>
            <Link
              to="/dcf"
              data-cursor
              className="text-[13px] text-ink-3 underline-offset-4 transition-colors hover:text-ink hover:underline"
            >
              full model →
            </Link>
          </div>
          {!result.valid && (
            <p className="mt-2 text-[13px] text-ink-3">
              WACC has to exceed terminal growth for the model to resolve. Nudge the discount rate up.
            </p>
          )}

          <div className="mt-6 grid grid-cols-1 gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
            {sliders}
          </div>
        </div>
      </div>
    </section>
  );
}
