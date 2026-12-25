import { useEffect, useState } from "react";
import type { RefObject } from "react";
import { mount } from "ascii.rest";
import type { Meta } from "ascii.rest";

// Plays a colour piece whose frames are computed in a worker (see
// frame-worker.ts) and only painted here, so its setup and per-frame cost never
// block the page. Starts once the canvas is within `margin` of the viewport.
// `spawn` and `meta` must be stable (module-level). Returns true once the first
// frame is up.
export function useWorkerPiece(
  ref: RefObject<HTMLCanvasElement>,
  meta: Meta,
  spawn: () => Worker,
  margin = "0px",
): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let worker: Worker | undefined;
    let stop: (() => void) | undefined;

    const start = () => {
      worker = spawn();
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
      { rootMargin: margin },
    );
    io.observe(canvas);

    return () => {
      io.disconnect();
      stop?.();
      worker?.terminate();
    };
  }, [ref, meta, spawn, margin]);

  return ready;
}
