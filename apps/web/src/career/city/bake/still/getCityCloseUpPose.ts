import type { CityLot } from "@/career/city/places/CityLot";
import { CityLotId } from "@/career/city/places/CityLotId";
import { cityServiceLots } from "@/career/city/places/cityServiceLots";
import type { CityCameraPose } from "@/career/city/scene/getCityCameraPose";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const DISTANCE = 34;
const TALL_DISTANCE = 50;
const HALF_HEIGHT = { service: 6, home: 4.4 } as const;
const ASIDE = 0.14;
const USUAL = { pitch: 0.36, above: 0.26 } as const;
const OVER_ROOF = { ...USUAL, pitch: 0.74 } as const;
const FRAMING: Readonly<Partial<Record<CityLotId, Framing>>> = {
  [CityLotId.SHOP.value]: { pitch: 0.2, above: 0.33, halfHeight: 6.2, distance: 33.8 },
  [CityLotId.NATIVE_FOREST.value]: { ...USUAL, above: 0.08 },
  [CityLotId.GEAR_SAVANNA.value]: OVER_ROOF,
  [CityLotId.MOUNT_INFINITY.value]: OVER_ROOF,
};

const TALL_FRAMING: Readonly<Partial<Record<CityLotId, TallFraming>>> = {
  [CityLotId.SHOP.value]: { pitch: 0.2, center: [0, 3.1, 0], span: 5.8, share: 0.7, down: 0.28 },
};

type TallFraming = { pitch: number; center: TrailVector; span: number; share: number; down: number };

type Framing = { pitch: number; above: number; halfHeight?: number; distance?: number };

type Params = { lot: CityLot; shape: number };

type TallParams = { building: CityLot["building"]; shape: number; framing: TallFraming };

function getTallPose({ building, shape, framing }: TallParams): CityCameraPose {
  const { pitch, center, span, share, down } = framing;
  const halfHeight = span / share / shape / 2;
  const drop = (1 - 2 * down) * halfHeight;
  const sine = Math.sin(pitch);
  const cosine = Math.cos(pitch);
  return {
    position: [
      building[0] + center[0],
      center[1] + sine * TALL_DISTANCE - cosine * drop,
      building[1] + center[2] + cosine * TALL_DISTANCE + sine * drop,
    ],
    pitch,
    fieldOfView: (Math.atan(halfHeight / TALL_DISTANCE) * 360) / Math.PI,
    offset: [0, 0],
  };
}

export function getCityCloseUpPose({ lot, shape }: Params): CityCameraPose {
  const { id, building, height } = lot;
  const tall = TALL_FRAMING[id];
  if (shape < 1 && tall) {
    return getTallPose({ building, shape, framing: tall });
  }
  const usualHalfHeight = cityServiceLots.includes(id) ? HALF_HEIGHT.service : HALF_HEIGHT.home;
  const { pitch, above, halfHeight = usualHalfHeight, distance = DISTANCE }: Framing = FRAMING[id] ?? USUAL;
  const drop = above * halfHeight;
  const sine = Math.sin(pitch);
  const cosine = Math.cos(pitch);
  return {
    position: [
      building[0] + ASIDE * halfHeight * shape,
      height / 2 + sine * distance - cosine * drop,
      building[1] + cosine * distance + sine * drop,
    ],
    pitch,
    fieldOfView: (Math.atan(halfHeight / distance) * 360) / Math.PI,
    offset: [0, 0],
  };
}
