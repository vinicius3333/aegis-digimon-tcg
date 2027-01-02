import { buildSplatCloud } from "@/career/journey/trail/bake/buildSplatCloud";
import { bakeKitModels } from "@/career/journey/trail/bake/scenery/bakeKitModels";
import type { SplatCloud } from "@/career/journey/trail/splat/SplatCloud";

type Params = { detail?: number };

export function buildTrailKit({ detail }: Params = {}): SplatCloud {
  return buildSplatCloud({ batches: bakeKitModels({ detail }) });
}
