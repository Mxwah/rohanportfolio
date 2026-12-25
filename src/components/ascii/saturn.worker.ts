import saturn, { meta } from "./saturn-rise";
import { serveFrames } from "./frame-worker";

serveFrames(saturn(), meta);
