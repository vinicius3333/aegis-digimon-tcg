import type { CityStillFraming } from "@/career/city/bake/still/CityStillFraming";
import { CityLotId } from "@/career/city/places/CityLotId";

export const cityStillViews: Readonly<Record<string, CityStillFraming>> = {
  arena: {
    lot: CityLotId.ARENA.value,
    wide: { eye: [-6, 6, 15], aim: [0, 0.8, 0], fieldOfView: 34, at: [0.5, 0.45] },
    tall: { eye: [-4.5, 9.3, 16], aim: [0, 0.14, 0], fieldOfView: 51, at: [0.5, 0.555] },
    tile: { eye: [6.4, 5, 9.4], aim: [0.2, 0.95, 0], fieldOfView: 26 },
  },
  ranked: {
    lot: CityLotId.ARENA.value,
    hasTrophy: true,
    wide: { eye: [6.9, 3.4, 1.2], aim: [0, 1.4, 0], fieldOfView: 82, at: [0.35, 0.315] },
    tall: { eye: [6.9, 3.4, 1.2], aim: [0, 1.4, 0], fieldOfView: 97, at: [0.5, 0.185] },
    tile: { eye: [6.9, 2.4, 1], aim: [0, 1.5, 0], fieldOfView: 28 },
  },
  result: {
    lot: CityLotId.ARENA.value,
    wide: { eye: [7, 6.5, 13], aim: [0, 1, 0], fieldOfView: 30, at: [0.34, 0.52] },
    tall: { eye: [7, 6.5, 13], aim: [0, 1, 0], fieldOfView: 46, at: [0.5, 0.38] },
  },
  standings: {
    lot: CityLotId.ARENA.value,
    wide: { eye: [3, 17, 13], aim: [0, 0, 0], fieldOfView: 34, at: [0.5, 0.35] },
    tall: { eye: [3, 17, 13], aim: [0, 0, 0], fieldOfView: 46, at: [0.5, 0.38] },
  },
  decks: {
    lot: CityLotId.LAB.value,
    wide: { eye: [6, 4, 15], aim: [-0.6, 1.8, 0], fieldOfView: 26, at: [0.5, 0.4] },
    tall: { eye: [6, 7, 17], aim: [-0.4, 1.2, 0], fieldOfView: 52, at: [0.5, 0.45] },
  },
  lab: {
    lot: CityLotId.LAB.value,
    wide: { eye: [-2, 5.5, 20], aim: [-0.55, 1.9, 0], fieldOfView: 70, at: [0.5, 0.17] },
    tall: { eye: [6, 6, 25], aim: [-0.7, 2, 0], fieldOfView: 56, at: [0.5, 0.17] },
  },
};
