import { useMemo } from "react";
import type { SplatCloud } from "@/career/journey/trail/splat/SplatCloud";
import { type SplatClouds, useSplatClouds } from "@/career/journey/trail/splat/useSplatClouds";

const KIT = "trail-kit";
const FAR = "trail-far";

export type TrailSplats = {
  kit: SplatCloud | undefined;
  far: SplatCloud | undefined;
  regions: SplatClouds;
};

export function useTrailSplats(regionIds: readonly string[]): TrailSplats {
  const regionKey = regionIds.join();
  const clouds = useSplatClouds([KIT, FAR, ...regionIds]);
  return useMemo(() => {
    const own = regionKey.split(",").flatMap((name) => (clouds[name] ? [[name, clouds[name]] as const] : []));
    return { kit: clouds[KIT], far: clouds[FAR], regions: Object.fromEntries(own) };
  }, [clouds, regionKey]);
}
