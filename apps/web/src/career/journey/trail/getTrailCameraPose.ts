import { getTrailPoint } from "@/career/journey/trail/getTrailPoint";
import { isTrailDocked } from "@/career/journey/trail/isTrailDocked";
import type { TrailCameraPose } from "@/career/journey/trail/TrailCameraPose";
import type { TrailLayout } from "@/career/journey/trail/TrailLayout";
import { trailStopShape } from "@/career/journey/trail/trailStopShape";

const LENS = { back: 31, height: 14, follow: 0.35, shift: 2.6 };
const LIFT = { open: 0.17, docked: 0.3 };
const TARGET_REACH = 10;
const CARD_WIDTH_PIXELS = 84;
const CARD_CENTRE = trailStopShape.pedestalHeight + trailStopShape.cardHeight / 2;
const WIDE_FRAME = 32;

type Params = { layout: TrailLayout; progress: number; width: number; height: number };

export function getTrailCameraPose({ layout, progress, width, height }: Params): TrailCameraPose {
  const last = layout.stops.length - 1;
  const clamped = Math.min(last, Math.max(0, progress));
  const from = layout.stops[Math.floor(clamped)]!;
  const to = layout.stops[Math.ceil(clamped)]!;
  const distance = from.distance + (to.distance - from.distance) * (clamped - from.index);
  const focus = getTrailPoint({ distance });
  const drop = LENS.height - CARD_CENTRE;
  const slope = Math.atan(drop / LENS.back);
  const depth = Math.hypot(drop, LENS.back);
  const cardWidth = trailStopShape.cardHeight * trailStopShape.cardRatio * Math.cos(slope);
  const frameWidth = (cardWidth * width) / CARD_WIDTH_PIXELS;
  const halfView = Math.atan((cardWidth * height) / CARD_WIDTH_PIXELS / 2 / depth);
  const lift = isTrailDocked({ width, height }) ? LIFT.docked : LIFT.open;
  const pitch = slope + Math.atan(Math.tan(halfView) * lift);
  const wander = Math.min(1, frameWidth / WIDE_FRAME);
  const x = focus.x * (1 - (1 - LENS.follow) * wander) + LENS.shift * wander;
  const y = focus.y + LENS.height;
  const z = focus.z + LENS.back;
  return {
    position: [x, y, z],
    target: [x, y - Math.tan(pitch) * TARGET_REACH, z - TARGET_REACH],
    fieldOfView: (halfView * 360) / Math.PI,
    depth,
  };
}
