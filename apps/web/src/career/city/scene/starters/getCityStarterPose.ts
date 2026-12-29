import { cityStarterSpots } from "@/career/city/places/cityStarterSpots";
import type { CityInset } from "@/career/city/scene/CityInset";
import type { CityCameraPose } from "@/career/city/scene/getCityCameraPose";

const DISTANCE = 36;
const PITCH = { wide: 0.6, tall: 0.7 } as const;
const SPAN = { width: 10.1, height: 10.1 } as const;
const MARGIN = 8;

type Params = { width: number; height: number; inset: CityInset };

export function getCityStarterPose({ width, height, inset }: Params): CityCameraPose {
  const freeWidth = Math.max(1, width - inset.left - inset.right);
  const freeHeight = Math.max(1, height - inset.top - inset.bottom);
  const pitch = freeWidth > freeHeight ? PITCH.wide : PITCH.tall;
  const sine = Math.sin(pitch);
  const cosine = Math.cos(pitch);
  const pixelsPerUnit = Math.min(freeWidth / SPAN.width, freeHeight / SPAN.height);
  const { stage, front } = cityStarterSpots;
  const drop = (front.radius * sine * DISTANCE) / (DISTANCE - front.radius * cosine);
  return {
    position: [stage[0], stage[1] + sine * DISTANCE, stage[2] + cosine * DISTANCE],
    pitch,
    fieldOfView: (Math.atan(height / 2 / pixelsPerUnit / DISTANCE) * 360) / Math.PI,
    offset: [(inset.right - inset.left) / 2, drop * pixelsPerUnit + MARGIN + inset.bottom - height / 2],
  };
}
