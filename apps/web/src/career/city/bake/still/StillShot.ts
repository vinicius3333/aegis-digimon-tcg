import type { PerspectiveCamera } from "three";
import type { StillBox } from "@/career/city/bake/still/StillBox";
import type { TrailMood } from "@/career/journey/trail/TrailMood";
import type { TrailSceneThemeEntry } from "@/career/journey/trail/TrailSceneTheme";

export type StillShot = {
  theme: TrailSceneThemeEntry;
  changeMood?: (mood: TrailMood) => TrailMood;
  hidden: readonly StillBox[];
  isPainted?: boolean;
  isSkyOnly?: boolean;
  onTaken: (taken: { canvas: HTMLCanvasElement; camera: PerspectiveCamera }) => void;
};
