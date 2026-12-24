import { parentPort, workerData } from "node:worker_threads";
import type { ReplayRecord } from "#api/replays/inputs/types";

console.log = console.info = console.debug = console.warn = () => {};
await import("#api/cards/index");
const { buildReportPlayback } = await import("#api/bugs/buildReportPlayback");

if (parentPort === null) throw new Error("Forum replay worker requires a parent port");
const port = parentPort;
const { record } = workerData as { record: ReplayRecord };
buildReportPlayback({ record })
  .then((playback) => port.postMessage({ playback }))
  .catch((error: unknown) => port.postMessage({ error: error instanceof Error ? error.message : String(error) }));
