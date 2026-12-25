import { useEffect, useRef } from "react";
import { mount } from "ascii.rest";
import type { Piece } from "ascii.rest";
import * as galaxy from "ascii.rest/pieces/galaxy";

// The opening scene's showpiece: the ascii.rest spiral galaxy (MIT). The library
// draws it in one ink; here each cell is coloured by its distance from the
// centre, a gold core cooling through violet to blue arms.
const { cols, rows } = galaxy.meta;
const PALETTE = ["#fff3d0", "#ffd08a", "#ff9f8a", "#d58be0", "#8f8cff", "#6fb1ff", "#5f8fe0"];

// A cell's colour depends only on where it is, so work it out once.
const COLORS = Uint8Array.from({ length: cols * rows }, (_, i) => {
  const x = ((i % cols) - cols / 2) / (cols / 2);
  const y = (Math.floor(i / cols) - rows / 2) / (rows / 2);
  return Math.min(PALETTE.length - 1, Math.floor(Math.hypot(x * 1.05, y) * PALETTE.length));
});

const SPEED = 1.5; // enough turn to notice in the few seconds the opening lasts

const PIECE: Piece = {
  meta: { ...galaxy.meta, palette: PALETTE },
  default: () => {
    const frame = galaxy.default();
    return (t, env) => {
      env?.color?.set(COLORS);
      return frame(t * SPEED, env);
    };
  },
};

export function SpiralGalaxy({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const stop = mount(canvas, PIECE);
    const fade = canvas.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: "ease-out" });
    return () => {
      fade?.cancel();
      stop();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none block shrink-0 ${className}`}
      style={{ width: "min(88vw, 60svh, 640px)" }}
    />
  );
}
