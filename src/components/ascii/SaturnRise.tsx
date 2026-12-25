import { useRef } from "react";
import { meta } from "./saturn-rise";
import { useWorkerPiece } from "./useWorkerPiece";

const spawn = () => new Worker(new URL("./saturn.worker.ts", import.meta.url), { type: "module" });

// The closing image, in its own colours. The worker only starts as Contact
// approaches.
export function SaturnRise() {
  const ref = useRef<HTMLCanvasElement>(null);
  const ready = useWorkerPiece(ref, meta, spawn, "1200px 0px");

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
