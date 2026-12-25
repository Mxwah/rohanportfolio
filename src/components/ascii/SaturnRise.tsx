import { useEffect, useRef, useState } from "react";
import { mount } from "ascii.rest";
import { meta } from "./saturn-rise";

// The closing image, and the one piece in colour. Frames are computed in a
// worker and painted here, so scrolling never waits on them. The worker only
// starts as Contact approaches.
export function SaturnRise() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let worker: Worker | undefined;
    let stop: (() => void) | undefined;

    const start = () => {
      worker = new Worker(new URL("./saturn.worker.ts", import.meta.url), { type: "module" });
      let latest: { text: string; color: Uint8Array } | undefined;
      let busy = true;
      worker.onmessage = (e) => {
        latest = e.data;
        busy = false;
        if (stop) return;
        // First frame in hand: paint it, then ask for the next on every tick.
        stop = mount(canvas, {
          meta,
          default: () => (t, env) => {
            if (!busy) {
              busy = true;
              worker?.postMessage(t);
            }
            env?.color?.set(latest!.color);
            return latest!.text;
          },
        });
        setReady(true);
      };
      worker.postMessage(0);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        start();
      },
      { rootMargin: "1200px 0px" },
    );
    io.observe(canvas);

    return () => {
      io.disconnect();
      stop?.();
      worker?.terminate();
    };
  }, []);

  const mask =
    "linear-gradient(to right, transparent, #000 14%, #000 86%, transparent), linear-gradient(to bottom, transparent, #000 16%, #000 84%, transparent)";
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none block w-full"
      style={{
        aspectRatio: `${meta.cols} / ${meta.rows * (meta.cell ?? 2)}`,
        opacity: ready ? 1 : 0,
        transition: "opacity 900ms var(--ease-out)",
        maskImage: mask,
        maskComposite: "intersect",
        WebkitMaskImage: mask,
        WebkitMaskComposite: "source-in",
      }}
    />
  );
}
