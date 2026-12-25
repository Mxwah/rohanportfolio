import type { Frame, Meta } from "ascii.rest";

// The worker side of useWorkerPiece. In: a time in seconds. Out: that frame.
export function serveFrames(frame: Frame, meta: Meta, speed = 1) {
  self.onmessage = (e: MessageEvent<number>) => {
    const color = new Uint8Array((meta.cols ?? 80) * (meta.rows ?? 24));
    const text = frame(e.data * speed, { paper: false, color });
    self.postMessage({ text, color });
  };
}
