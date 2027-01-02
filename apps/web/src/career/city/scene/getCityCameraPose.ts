import type { CityLot } from "@/career/city/places/CityLot";
import { cityServiceLots } from "@/career/city/places/cityServiceLots";
import type { CityInset } from "@/career/city/scene/CityInset";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const HALF_VIEW = 15;
const PITCH = { wide: 0.6, tall: 0.76 } as const;
const SKY_SHARE = 0.75;
const HALF_BUILDING = { service: 2.9, home: 1.6 } as const;
const HALF_PEDESTAL = 1.6;
const HEADROOM = 1.4;
const SMALLEST_HALF_WIDTH = 9;

type Params = { width: number; height: number; inset: CityInset; lots: readonly CityLot[] };

type Edge = { across: number; along: number };

type FitParams = { edges: readonly Edge[]; slope: number };

export type CityCameraPose = {
  position: TrailVector;
  pitch: number;
  fieldOfView: number;
  offset: readonly [x: number, y: number];
};

function fitEdges({ edges, slope }: FitParams): { low: number; high: number; back: number } {
  const high = Math.max(...edges.map(({ across, along }) => across - slope * along));
  const low = Math.max(...edges.map(({ across, along }) => -across - slope * along));
  return { low, high, back: (high + low) / (2 * slope) };
}

function getCorners({ id, building: [x, z], height, pedestal }: CityLot): TrailVector[] {
  const reach = Math.abs(x) + (cityServiceLots.includes(id) ? HALF_BUILDING.service : HALF_BUILDING.home);
  return [-1, 1].flatMap((side): TrailVector[] => [
    [side * Math.max(reach, SMALLEST_HALF_WIDTH), 0, z],
    [side * reach, height + HEADROOM, z],
    [side * (Math.abs(pedestal[0]) + HALF_PEDESTAL), 0, pedestal[1] + HALF_PEDESTAL],
  ]);
}

export function getCityCameraPose({ width, height, inset, lots }: Params): CityCameraPose {
  const freeWidth = Math.max(1, width - inset.left - inset.right);
  const freeHeight = Math.max(1, height - inset.top - inset.bottom);
  const pitch = freeWidth > freeHeight ? PITCH.wide : PITCH.tall;
  const sine = Math.sin(pitch);
  const cosine = Math.cos(pitch);
  const slope = Math.tan((HALF_VIEW * Math.PI) / 180) / height;
  const corners = lots.flatMap(getCorners);
  const along = corners.map(([, y, z]) => -y * sine - z * cosine);
  const sideways = fitEdges({
    edges: corners.map(([x], index) => ({ across: x, along: along[index]! })),
    slope: slope * freeWidth,
  });
  const upward = fitEdges({
    edges: corners.map(([, y, z], index) => ({ across: y * cosine - z * sine, along: along[index]! })),
    slope: slope * freeHeight,
  });
  const back = Math.max(sideways.back, upward.back);
  const spare = slope * freeHeight * (back - upward.back);
  const rise = (upward.high - upward.low) / 2 + spare * (2 * SKY_SHARE - 1);
  return {
    position: [(sideways.high - sideways.low) / 2, rise * cosine + back * sine, -rise * sine + back * cosine],
    pitch,
    fieldOfView: HALF_VIEW * 2,
    offset: [(inset.right - inset.left) / 2, (inset.bottom - inset.top) / 2],
  };
}
