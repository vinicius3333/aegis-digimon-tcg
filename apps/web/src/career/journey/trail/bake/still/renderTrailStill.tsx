import { createRoot } from "react-dom/client";
import type { StillShot } from "@/career/city/bake/still/StillShot";
import { stillLooks } from "@/career/journey/trail/bake/still/stillLooks";
import { TrailStill } from "@/career/journey/trail/bake/still/TrailStill";
import { tallStillSteps } from "@/career/journey/trail/bake/still/tallStillSteps";
import { TrailStillKind } from "@/career/journey/trail/bake/still/TrailStillKind";
import { careerTrailLayout } from "@/career/journey/trail/careerTrailLayout";
import type { TrailSceneThemeEntry } from "@/career/journey/trail/TrailSceneTheme";

const BEST_VIEW = 2.3;

type Params = { container: HTMLElement; regionId: string; kind: TrailStillKind; theme?: TrailSceneThemeEntry };

type ShowStillShot = (shot: StillShot) => void;

export function renderTrailStill({ container, regionId, kind, theme }: Params): ShowStillShot {
  const { regions } = careerTrailLayout;
  const look = stillLooks[regionId];
  const sourceId = look?.regionId ?? regionId;
  const span = regions.find(({ region }) => region.id === sourceId);
  if (!span) {
    throw new Error(`There is no career region called ${regionId}`);
  }
  const bestStop = span.index === regions.length - 1 ? span.lastStop : span.firstStop + BEST_VIEW;
  const stopIndex =
    kind === TrailStillKind.WIDE.value
      ? bestStop
      : span.firstStop + (kind === TrailStillKind.TALL.value ? (tallStillSteps[sourceId] ?? 0) : 0);
  const root = createRoot(container);
  const still = { regionId: sourceId, stopIndex, kind, look };
  if (theme) {
    root.render(<TrailStill {...still} theme={theme} />);
  }
  return (shot) => root.render(<TrailStill {...still} theme={shot.theme} shot={shot} />);
}
