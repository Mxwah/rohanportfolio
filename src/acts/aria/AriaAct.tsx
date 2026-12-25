import { useEffect, useRef } from "react";
import { mount } from "ascii.rest";
import { Reveal } from "../../components/layout/Reveal";
import { Section } from "../../components/layout/Section";
import ariaMark, { meta } from "./aria-mark";

const DETAIL_LINES = [
  "Authored the governing constitution and bylaws.",
  "Designed the brand identity system and built the public website.",
  "Built the 9-month operating plan.",
  "Staffed a 7-person executive board, built ties with four university departments, and brought in industry speakers.",
];

// The mark opens once, when enough of it is on screen to be watched.
function AriaMark() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let stop: (() => void) | undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        stop = mount(canvas, { meta, default: ariaMark });
      },
      { threshold: 0.35 },
    );
    io.observe(canvas);
    return () => {
      io.disconnect();
      stop?.();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label="ARIA mark"
      className="pointer-events-none mx-auto block w-full max-w-[300px] sm:max-w-[380px] lg:max-w-[560px]"
      style={{ aspectRatio: "1" }}
    />
  );
}

// ARIA: the mark on one side, the founder story on the other. Not pinned: it
// scrolls like any other section, so nothing here waits on the visitor.
export function AriaAct() {
  return (
    <Section id="aria" className="border-t border-line">
      <div className="grid items-center gap-10 md:grid-cols-2 md:gap-12 lg:gap-20">
        <AriaMark />
        <Reveal>
          <h2>
            <img src="/aria/ARIA_wordmark_white_transparent.svg" alt="ARIA" className="-ml-0.5 h-10" />
          </h2>
          <div className="mt-3 font-mono text-[11px] tracking-[0.18em] text-ink-2">
            APPLIED REASONING &amp; INNOVATION AKRON
          </div>
          <div className="mt-2 text-[15px] italic text-ink-2">the tomorrow of today.</div>

          <div className="mt-8 font-mono text-[12px] text-ink-3">Founder &amp; President</div>
          <div
            className="mt-2 font-display text-[clamp(3rem,7vw,5rem)] font-extrabold leading-[0.9] tracking-tight text-ink"
            style={{ fontVariantNumeric: "tabular-nums" }}
          >
            50+
          </div>
          <p className="mt-3 max-w-md text-lg text-ink-2">
            members in the first semester, up from 19 charter members at launch.
          </p>

          <ul className="mt-7 flex max-w-lg flex-col gap-3 border-t border-line pt-6">
            {DETAIL_LINES.map((line) => (
              <li key={line} className="text-[14px] leading-relaxed text-ink-2">
                {line}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </Section>
  );
}
