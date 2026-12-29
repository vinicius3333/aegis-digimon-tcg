import type { SplatCloud } from "@/career/journey/trail/splat/SplatCloud";
import { unpackSplatCloud } from "@/career/journey/trail/splat/unpackSplatCloud";

type Params = { name: string; signal: AbortSignal };

export async function loadSplatCloud({ name, signal }: Params): Promise<SplatCloud> {
  const response = await fetch(`/career-trail/${name}.splat`, { signal });
  if (!response.ok || !response.body) {
    throw new Error(`The trail scenery ${name} did not load (${response.status})`);
  }
  const unzipped = response.body.pipeThrough(new DecompressionStream("gzip"));
  return unpackSplatCloud(new Uint8Array(await new Response(unzipped).arrayBuffer()));
}
