import type { CityBackdropGrade } from "@/career/city/bake/still/CityBackdropGrade";
import { TrailSceneTheme } from "@/career/journey/trail/TrailSceneTheme";

export const cityBackdropGrades: Readonly<Record<TrailSceneTheme, CityBackdropGrade>> = {
  [TrailSceneTheme.DAY.value]: { sun: [1.12, 1.08, 1], shade: [1, 1.01, 1], saturation: 1.12, contrast: 1.05 },
  [TrailSceneTheme.DUSK.value]: { sun: [1.24, 1.2, 1.18], shade: [1.1, 1.12, 1.16], saturation: 1.12, contrast: 1.06 },
};
