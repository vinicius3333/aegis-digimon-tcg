import { useFrame } from "@react-three/fiber";
import type { PerspectiveCamera } from "three";
import type { CityLot } from "@/career/city/places/CityLot";
import type { CityInset } from "@/career/city/scene/CityInset";
import { type CityCameraPose, getCityCameraPose } from "@/career/city/scene/getCityCameraPose";
import { poseCityCamera } from "@/career/city/scene/poseCityCamera";
import { useAmbientFrames } from "@/career/journey/trail/scene/useAmbientFrames";
import type { TrailMotion } from "@/career/journey/trail/TrailMotion";

type Props = {
  lots: readonly CityLot[];
  motion: TrailMotion;
  inset: CityInset;
  fixedPose?: CityCameraPose;
  reducedMotion: boolean;
};

export function CityCameraRig({ lots, motion, inset, fixedPose, reducedMotion }: Props) {
  useAmbientFrames({ motion, reducedMotion });

  useFrame((state) => {
    const { width, height } = state.size;
    const pose = fixedPose ?? getCityCameraPose({ width, height, inset, lots });
    poseCityCamera({ camera: state.camera as PerspectiveCamera, pose, width, height });
  });

  return null;
}
