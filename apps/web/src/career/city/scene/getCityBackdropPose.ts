import type { CityInset } from "@/career/city/scene/CityInset";
import type { CityCameraPose } from "@/career/city/scene/getCityCameraPose";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const MIDDLE: TrailVector = [0, 1.6, -13.3];
const SPAN = { width: 11.6, height: 14.8 } as const;
const PITCH = { wide: 0.6, tall: 0.7 } as const;
const DISTANCE = 36;

type Params = { width: number; height: number; inset: CityInset };

export function getCityBackdropPose({ width, height, inset }: Params): CityCameraPose {
  const freeWidth = Math.max(1, width - inset.left - inset.right);
  const freeHeight = Math.max(1, height - inset.top - inset.bottom);
  const pitch = freeWidth > freeHeight ? PITCH.wide : PITCH.tall;
  const pixelsPerUnit = Math.min(freeWidth / SPAN.width, freeHeight / SPAN.height);
  return {
    position: [MIDDLE[0], MIDDLE[1] + Math.sin(pitch) * DISTANCE, MIDDLE[2] + Math.cos(pitch) * DISTANCE],
    pitch,
    fieldOfView: (Math.atan(height / 2 / pixelsPerUnit / DISTANCE) * 360) / Math.PI,
    offset: [(inset.right - inset.left) / 2, (inset.bottom - inset.top) / 2],
  };
}
