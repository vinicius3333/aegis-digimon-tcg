import { useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3, type PerspectiveCamera } from "three";
import { cityStandShape } from "@/career/city/places/cityStandShape";
import type { CityResident } from "@/career/city/residents/CityResident";
import { cityResidentSpots } from "@/career/city/residents/cityResidentSpots";
import { placeElementOver } from "@/career/city/scene/placeElementOver";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const HALF_WIDTH = 1.1;

type Props = { residents: readonly CityResident[]; elements: RefObject<Map<string, HTMLElement>> };

function getCorners([x, y, z]: TrailVector): Vector3[] {
  return [-HALF_WIDTH, HALF_WIDTH].flatMap((side) => [
    new Vector3(x + side, y, z + HALF_WIDTH / 2),
    new Vector3(x + side, y + cityStandShape.height, z),
  ]);
}

export function CityResidentRig({ residents, elements }: Props) {
  const placed = useRef("");

  useFrame((state) => {
    const camera = state.camera as PerspectiveCamera;
    const { width, height } = state.size;
    const view = `${width} ${height} ${camera.projectionMatrix.elements.join(" ")} ${residents.map(({ id }) => id)}`;
    if (view === placed.current) {
      return;
    }
    placed.current = view;
    for (const [index, { id }] of residents.entries()) {
      const element = elements.current?.get(id);
      const spot = cityResidentSpots[index];
      if (element && spot) {
        placeElementOver({ element, corners: getCorners(spot), camera, width, height });
      }
    }
  });

  return null;
}
