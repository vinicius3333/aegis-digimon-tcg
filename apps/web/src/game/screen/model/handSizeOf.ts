import type { ArenaLayout } from "@/game/screen/hooks/useArenaLayout";

const COMPACT_SCALE = 0.64;
const COMPACT_MIN_WIDTH = 44;
const COMPACT_MIN_EXPOSURE = 26;
const ENLARGED_SCALE = 1.9;
const ENLARGED_EXPOSED_FRACTION = 0.53;

type Params = {
  layout: Pick<ArenaLayout, "portraitArena" | "handCardWidth" | "handMinExposure">;
  picking: boolean;
  available: boolean;
  enlarged: boolean;
};

export type HandSize = {
  dockCardWidth: number;
  cardWidth: number;
  minExposure: number | undefined;
  compact: boolean;
  enlarged: boolean;
};

export function handSizeOf({ layout, picking, available, enlarged }: Params): HandSize {
  const { handCardWidth, handMinExposure } = layout;
  if (!available || !layout.portraitArena)
    return {
      dockCardWidth: handCardWidth,
      cardWidth: handCardWidth,
      minExposure: handMinExposure,
      compact: false,
      enlarged: false,
    };
  const dockCardWidth = Math.max(COMPACT_MIN_WIDTH, Math.round(handCardWidth * COMPACT_SCALE));
  if (!enlarged && !picking)
    return {
      dockCardWidth,
      cardWidth: dockCardWidth,
      minExposure: COMPACT_MIN_EXPOSURE,
      compact: true,
      enlarged: false,
    };
  const cardWidth = Math.round(dockCardWidth * ENLARGED_SCALE);
  return {
    dockCardWidth,
    cardWidth,
    minExposure: Math.round(cardWidth * ENLARGED_EXPOSED_FRACTION),
    compact: false,
    enlarged: true,
  };
}
