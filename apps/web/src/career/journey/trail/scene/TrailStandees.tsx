import { useThree } from "@react-three/fiber";
import { Fragment } from "react";
import { isTrailStopCovered } from "@/career/journey/trail/isTrailStopCovered";
import type { TrailLayout } from "@/career/journey/trail/TrailLayout";
import type { TrailMood } from "@/career/journey/trail/TrailMood";
import type { TrailSceneThemeEntry } from "@/career/journey/trail/TrailSceneTheme";
import { trailStopShape } from "@/career/journey/trail/trailStopShape";
import { TrailStopState } from "@/career/journey/trail/TrailStopState";
import { findStandeeShape } from "@/career/standee/findStandeeShape";
import { frostLight } from "@/career/standee/frostLight";
import { lockedStandee } from "@/career/standee/lockedStandee";
import { NamedStandee } from "@/career/standee/NamedStandee";
import { Standee } from "@/career/standee/Standee";
import { TrailBeacon } from "@/career/journey/trail/scene/TrailBeacon";
import { TrailStopPulse } from "@/career/journey/trail/scene/TrailStopPulse";
import { useStandeeTexture } from "@/career/standee/useStandeeTexture";

const STOPS_BEHIND = 4;
const STOPS_AHEAD = 13;
const LEAN = 0.12;
const HEIGHT = 3;
const MAXIMUM_WIDTH = 3;
const { pedestalHeight, bossScale } = trailStopShape;
const lockedShape = findStandeeShape(lockedStandee)!;

type Props = {
  layout: TrailLayout;
  states: readonly TrailStopState[];
  selectedIndex: number;
  theme: TrailSceneThemeEntry;
  moods: Readonly<Record<string, TrailMood>>;
  reducedMotion: boolean;
};

export function TrailStandees({ layout, states, selectedIndex, theme, moods, reducedMotion }: Props) {
  const lockedTexture = useStandeeTexture(lockedStandee);
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);
  const near = layout.stops.slice(Math.max(0, selectedIndex - STOPS_BEHIND), selectedIndex + STOPS_AHEAD);
  return near.map((stop) => {
    const { index, foe, region, x, y, z } = stop;
    const scale = foe.boss ? bossScale : 1;
    const standee = {
      spot: { x, y: y + pedestalHeight * scale, z, scale },
      height: HEIGHT,
      maximumWidth: MAXIMUM_WIDTH,
      lean: LEAN,
      isSelected: index === selectedIndex,
      isAway: isTrailStopCovered({ layout, stop, selectedIndex, width, height }),
      isClear: false,
      light: theme.cardLight,
      night: moods[region.id]!.night,
      reducedMotion,
    };
    if ((states[index] ?? TrailStopState.LOCKED.value) !== TrailStopState.LOCKED.value) {
      return (
        <Fragment key={foe.id}>
          {states[index] === TrailStopState.CURRENT.value ? (
            <TrailBeacon spot={standee.spot} reducedMotion={reducedMotion} />
          ) : null}
          <TrailStopPulse
            spot={standee.spot}
            isPulsing={!reducedMotion && states[index] === TrailStopState.CURRENT.value}
          >
            <NamedStandee {...standee} name={foe.name} isFaded={states[index] === TrailStopState.BEATEN.value} />
          </TrailStopPulse>
        </Fragment>
      );
    }
    return lockedTexture ? (
      <Standee
        key={foe.id}
        {...standee}
        light={theme.cardLight * frostLight}
        shape={lockedShape}
        texture={lockedTexture}
      />
    ) : null;
  });
}
