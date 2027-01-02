import type { SplatCloud } from "@/career/journey/trail/splat/SplatCloud";
import { useSplatClouds } from "@/career/journey/trail/splat/useSplatClouds";

const CITY = "file-city";
const NAMES = [CITY];

export function useCityCloud(): SplatCloud | undefined {
  return useSplatClouds(NAMES)[CITY];
}
