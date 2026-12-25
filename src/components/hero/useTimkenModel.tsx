import { useMemo, useState } from "react";
import { BASE_CASE, runDcf } from "../../lib/dcf";
import { fmtPct } from "../../lib/format";
import { Slider } from "../ui/Slider";

// Driver state for the Timken model, shared by the hero and /dcf so both open
// on the same base case with the same ranges.

const toSlider = (v: number) => Math.round(v * 1000) / 10;
const BASE = {
  growth: toSlider(BASE_CASE.growth),
  margin: toSlider(BASE_CASE.margin),
  wacc: toSlider(BASE_CASE.wacc),
  tgr: toSlider(BASE_CASE.tgr),
};
// The slider reads 9.2 but the workbook's WACC is 9.1958. Measuring drags from
// the unrounded base keeps the opening numbers equal to the workbook's.
const fromSlider = (key: keyof typeof BASE, v: number) => BASE_CASE[key] + (v - BASE[key]) / 100;

const DRIVERS: { key: keyof typeof BASE; label: string; min: number; max: number; step: number }[] = [
  { key: "growth", label: "Avg revenue growth", min: 0, max: 10, step: 0.1 },
  { key: "margin", label: "EBITDA margin", min: 10, max: 30, step: 0.5 },
  { key: "wacc", label: "WACC", min: 6, max: 14, step: 0.1 },
  { key: "tgr", label: "Terminal growth", min: 0, max: 4, step: 0.1 },
];

export function useTimkenModel() {
  const [drivers, setDrivers] = useState(BASE);

  const result = useMemo(
    () =>
      runDcf({
        growth: fromSlider("growth", drivers.growth),
        margin: fromSlider("margin", drivers.margin),
        wacc: fromSlider("wacc", drivers.wacc),
        tgr: fromSlider("tgr", drivers.tgr),
      }),
    [drivers],
  );

  const sliders = DRIVERS.map((d) => (
    <Slider
      key={d.key}
      label={d.label}
      value={drivers[d.key]}
      min={d.min}
      max={d.max}
      step={d.step}
      format={fmtPct}
      onChange={(v) => setDrivers((prev) => ({ ...prev, [d.key]: v }))}
    />
  ));

  const isBase = DRIVERS.every((d) => drivers[d.key] === BASE[d.key]);
  return { result, sliders, isBase, reset: () => setDrivers(BASE) };
}
