import { Link } from "react-router-dom";
import { ASSUMPTIONS, REV_FY26, type DcfYear } from "../lib/dcf";
import { fmtMoney, fmtMultiple, fmtPct } from "../lib/format";
import { CountUp } from "../components/hero/CountUp";
import { FcfChart } from "../components/hero/FcfChart";
import { useTimkenModel } from "../components/hero/useTimkenModel";

// The full Timken instrument. Same model as the hero, with the whole 5-year
// projection laid out as a table. A WACC sensitivity grid is the next build.

const TABLE_ROWS: { label: string; get: (y: DcfYear) => number }[] = [
  { label: "Revenue", get: (y) => y.revenue },
  { label: "Adj. EBITDA", get: (y) => y.ebitda },
  { label: "EBIT", get: (y) => y.ebit },
  { label: "NOPAT", get: (y) => y.nopat },
  { label: "+ D&A", get: (y) => y.da },
  { label: "− Capex", get: (y) => y.capex },
  { label: "− ΔNWC", get: (y) => y.dnwc },
  { label: "Unlevered FCF", get: (y) => y.fcf },
  { label: "PV of FCF", get: (y) => y.pvFcf },
];

export function DcfPage() {
  const { result, sliders, isBase, reset } = useTimkenModel();

  return (
    <div
      className="relative mx-auto max-w-shell px-6 pb-28 pt-28 sm:px-8"
      style={{ zIndex: "var(--z-content)" as unknown as number }}
    >
      <Link to="/" data-cursor className="text-[13px] text-ink-2 no-underline hover:text-ink">
        ← back
      </Link>

      <h1 className="mt-6 text-[clamp(2.2rem,5vw,3.4rem)] font-bold text-ink">Timken DCF</h1>
      <p className="mt-4 max-w-prose text-ink-2">
        A 5-year unlevered discounted-cash-flow valuation of The Timken Company (NYSE: TKR), rebuilt
        from my December 2026 Excel model. It opens on the base case; drag the drivers and the whole
        projection re-solves.
      </p>

      <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-1">
            {sliders}
          </div>

          <button
            type="button"
            data-cursor
            onClick={reset}
            disabled={isBase}
            className="mt-5 text-[13px] text-ink-2 underline underline-offset-4 transition-colors hover:text-ink disabled:text-ink-3 disabled:no-underline"
          >
            {isBase ? "Base case" : "Reset to base case"}
          </button>

          <div className="mt-6 grid grid-cols-3 gap-4 border-t border-line pt-6">
            <div>
              <div className="text-[11px] uppercase tracking-wide text-ink-3">EV</div>
              <div className="mt-1 font-mono text-xl text-ink">
                {result.valid ? <CountUp value={result.enterpriseValue} format={fmtMoney} /> : "n/a"}
              </div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wide text-ink-3">Exit mult.</div>
              <div className="mt-1 font-mono text-xl text-ink">
                {result.valid ? <CountUp value={result.exitMultiple} format={fmtMultiple} /> : "n/a"}
              </div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wide text-ink-3">Terminal %</div>
              <div className="mt-1 font-mono text-xl text-ink">
                {result.valid ? fmtPct(result.terminalPct) : "n/a"}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8">
          <FcfChart years={result.years} />

          <div className="mt-10 overflow-x-auto">
            <table className="w-full border-collapse text-right">
              <thead>
                <tr className="border-b border-line-strong">
                  <th className="py-2 text-left text-[12px] font-medium text-ink-2">Metric ($M)</th>
                  {result.years.map((y) => (
                    <th key={y.year} className="tnum py-2 pl-4 text-[12px] font-medium text-ink-2">
                      {y.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TABLE_ROWS.map((row) => (
                  <tr key={row.label} className="border-b border-line">
                    <td className="py-2 text-left text-[13px] text-ink-2">{row.label}</td>
                    {result.years.map((y) => (
                      <td key={y.year} className="tnum py-2 pl-4 text-[13px] text-ink">
                        {fmtMoney(row.get(y))}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <td className="py-2 text-left text-[13px] text-ink-2">Terminal value (PV)</td>
                  <td colSpan={4} />
                  <td className="tnum py-2 pl-4 text-[13px] text-ink">
                    {result.valid ? fmtMoney(result.pvTerminal) : "n/a"}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="mt-8 text-[13px] text-ink-3">
            FY2026E revenue of {fmtMoney(REV_FY26)} from management&apos;s sales guide. Growth fades by 2
            points over the forecast. Tax {fmtPct(ASSUMPTIONS.tax * 100)}, D&amp;A{" "}
            {fmtPct(ASSUMPTIONS.daPct * 100)} and capex {fmtPct(ASSUMPTIONS.capexPct * 100)} of revenue,
            working capital {fmtPct(ASSUMPTIONS.nwcPct * 100)} of added revenue; terminal-year D&amp;A
            equals capex. Sources: Timken FY2025 10-K and earnings releases, U.S. Treasury, Damodaran
            and Yahoo Finance. A student model built only from public information, not investment advice
            and not affiliated with Timken.
          </p>
        </div>
      </div>
    </div>
  );
}
