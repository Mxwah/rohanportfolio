import saturn, { meta } from "./saturn-rise";

// Saturn takes ~270ms to set up and several ms a frame, so all of it happens
// here, off the main thread. In: a time in seconds. Out: that frame.
const frame = saturn();

self.onmessage = (e: MessageEvent<number>) => {
  const color = new Uint8Array(meta.cols * meta.rows);
  const text = frame(e.data, { paper: false, color });
  self.postMessage({ text, color });
};
