// The DCF engine: Rohan's Timken (NYSE: TKR) model, December 2026, rebuilt from
// the Excel workbook. Pure functions only: given the four drivers, return the
// 5-year projection and the headline outputs. No DOM, no React, reused by the
// hero and the full /dcf page.
//
// The model stops at enterprise value on purpose. Per-share value is not shown
// on the site (Rohan's call), so the bridge to equity is not in the code either.

export interface DcfInputs {
  growth: number; // average annual revenue growth over the forecast (decimal)
  margin: number; // adjusted EBITDA margin (decimal)
  wacc: number; // discount rate (decimal)
  tgr: number; // terminal growth rate (decimal)
}

export interface DcfYear {
  year: number;
  label: string;
  revenue: number;
  ebitda: number;
  da: number;
  ebit: number;
  nopat: number;
  capex: number;
  dnwc: number;
  fcf: number; // unlevered free cash flow
  discountFactor: number;
  pvFcf: number; // present value of that year's FCF
}

export interface DcfResult {
  years: DcfYear[];
  pvFcfs: number; // sum of the present values of the 5 explicit FCFs
  terminalValue: number; // undiscounted Gordon-growth terminal value
  pvTerminal: number; // present value of the terminal value
  enterpriseValue: number;
  terminalPct: number; // share of EV that comes from the terminal value
  exitMultiple: number; // terminal value / final-year EBITDA
  valid: boolean; // false when WACC <= TGR (terminal value breaks down)
}

// Filing inputs, $M. FY2025 10-K, Q4 2025 and Q3 2026 releases.
const SALES_FY25 = 4581.8;
const DA_PCT = 230.1 / SALES_FY25;
const CAPEX_PCT = 148.2 / SALES_FY25;
const NWC_PCT = (689.4 + 137.6 + 1243.3 - 353.2 - 498.6) / SALES_FY25;
// Average of the FY2025 and 9M 2026 effective rates.
const TAX = (98.7 / 416 + 98.4 / 341.2) / 2;
// FY2026E: management's 5.5% sales growth guide.
export const REV_FY26 = SALES_FY25 * 1.055;

// Growth fades 5.0% to 3.0% over FY2027E to FY2031E (average 4.0%). The growth
// driver shifts the whole path, so the fade survives every slider position.
const GROWTH_PATH = [0.05, 0.045, 0.04, 0.035, 0.03];
const GROWTH_AVG = 0.04;
const FIRST_YEAR = 27;
const HORIZON = GROWTH_PATH.length;

export const ASSUMPTIONS = { daPct: DA_PCT, capexPct: CAPEX_PCT, nwcPct: NWC_PCT, tax: TAX };

export const BASE_CASE: DcfInputs = {
  growth: GROWTH_AVG,
  margin: 0.18,
  wacc: 0.091958, // CAPM cost of equity, synthetic-rating cost of debt
  tgr: 0.025,
};

export function runDcf(input: DcfInputs): DcfResult {
  const years: DcfYear[] = [];
  let prev = REV_FY26;

  GROWTH_PATH.forEach((g, i) => {
    const year = i + 1;
    const revenue = prev * (1 + g + (input.growth - GROWTH_AVG));
    const ebitda = revenue * input.margin;
    const da = revenue * DA_PCT;
    const ebit = ebitda - da;
    const nopat = ebit * (1 - TAX);
    const capex = revenue * CAPEX_PCT;
    const dnwc = (revenue - prev) * NWC_PCT;
    const fcf = nopat + da - capex - dnwc;
    const discountFactor = 1 / Math.pow(1 + input.wacc, year);
    years.push({
      year,
      label: `FY${FIRST_YEAR + i}E`,
      revenue,
      ebitda,
      da,
      ebit,
      nopat,
      capex,
      dnwc,
      fcf,
      discountFactor,
      pvFcf: fcf * discountFactor,
    });
    prev = revenue;
  });

  // Terminal year is normalized: D&A converges to capex, so growth is not
  // funded by an asset base that is quietly shrinking.
  const last = years[HORIZON - 1];
  const revT = last.revenue * (1 + input.tgr);
  const fcfT =
    revT * (input.margin - CAPEX_PCT) * (1 - TAX) - (revT - last.revenue) * NWC_PCT;

  // Gordon growth divides by (WACC - TGR), which explodes once WACC <= TGR.
  const valid = input.wacc > input.tgr;
  const terminalValue = valid ? fcfT / (input.wacc - input.tgr) : 0;
  const pvTerminal = terminalValue * last.discountFactor;
  const pvFcfs = years.reduce((sum, y) => sum + y.pvFcf, 0);
  const enterpriseValue = pvFcfs + pvTerminal;

  return {
    years,
    pvFcfs,
    terminalValue,
    pvTerminal,
    enterpriseValue,
    terminalPct: enterpriseValue !== 0 ? (pvTerminal / enterpriseValue) * 100 : 0,
    exitMultiple: last.ebitda !== 0 ? terminalValue / last.ebitda : 0,
    valid,
  };
}
