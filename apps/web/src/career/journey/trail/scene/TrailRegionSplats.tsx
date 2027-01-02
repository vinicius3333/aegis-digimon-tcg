import type { ComponentProps } from "react";
import { TrailMotes } from "@/career/journey/trail/scene/TrailMotes";
import { TrailRegionMesh } from "@/career/journey/trail/scene/TrailRegionMesh";

export function TrailRegionSplats(props: ComponentProps<typeof TrailRegionMesh>) {
  return (
    <>
      <TrailRegionMesh {...props} />
      <TrailMotes cloud={props.cloud} reducedMotion={props.reducedMotion} />
    </>
  );
}
