import { CityBackdropPlace } from "@/career/city/backdrop/CityBackdropPlace";
import { CityGlow } from "@/career/city/backdrop/CityGlow";
import { CityMotion } from "@/career/city/backdrop/CityMotion";
import { cityLamps } from "@/career/city/bake/cityLamps";
import type { StillCut, StillLight } from "@/career/city/bake/still/StillCut";
import { trailLampShape } from "@/career/journey/trail/trailLampShape";

const BOARD = { middle: 2.35, row: 0.62 } as const;
const SHELVES = [1.95, 1.6, 1.25] as const;
const GOODS = [0.75, 1.1, 1.45] as const;

const cuts: readonly StillCut[] = [
  ...[-2.4, 2.4].map((x): StillCut => ({
    motion: CityMotion.FLAG.value,
    place: "arena",
    low: [x + 0.09, 2.3, -2.3],
    high: [x + 1.25, 3.45, -1.7],
  })),
  { motion: CityMotion.STILL.value, place: "arena", low: [-1.15, 0.85, -1.15], high: [1.15, 2.6, 1.15] },
  { motion: CityMotion.STILL.value, place: "arena", low: [-1.6, 2.02, -2.56], high: [1.6, 3.48, -2.38] },
  ...[1, 0, -1].map((row): StillCut => ({
    motion: CityMotion.STILL.value,
    place: "missions",
    low: [-1.85, BOARD.middle + row * BOARD.row - 0.24, 0.23],
    high: [1.8, BOARD.middle + row * BOARD.row + 0.24, 0.4],
  })),
  { motion: CityMotion.STILL.value, place: "missions", low: [-0.95, 4.2, -0.4], high: [0.95, 5.6, 0.6] },
  { motion: CityMotion.STILL.value, place: "stall", low: [-2.15, 2.04, -0.62], high: [2.15, 3.4, 1.75] },
  { motion: CityMotion.STILL.value, place: "stall", low: [-0.95, 2.04, -0.74], high: [0.95, 2.6, -0.62] },
  { motion: CityMotion.STILL.value, place: "stall", low: [-0.12, 1.1, 0.25], high: [0.52, 1.8, 0.95] },
  { motion: CityMotion.STILL.value, place: "stall", low: [-1.6, 1.1, 0.1], high: [-0.93, 2.1, 1.2] },
  { motion: CityMotion.STILL.value, place: "stall", low: [-0.93, 1.1, 0], high: [-0.2, 2.1, 1.1] },
  ...GOODS.map((x): StillCut => ({
    motion: CityMotion.STILL.value,
    place: "stall",
    low: [x - 0.17, 1.09, 0.35],
    high: [x + 0.17, 1.5, 0.75],
  })),
  ...SHELVES.map((y): StillCut => ({
    motion: CityMotion.STILL.value,
    place: "vending",
    low: [-0.74, y - 0.13, 0.505],
    high: [0.74, y + 0.17, 0.7],
  })),
  { motion: CityMotion.STILL.value, place: "shop", low: [-1.35, 5.28, 0.2], high: [0.15, 6.7, 0.6] },
  { motion: CityMotion.STILL.value, place: "plaza", low: [-0.8, 1.06, -0.8], high: [0.8, 2.8, 0.8] },
  {
    motion: CityMotion.BOB.value,
    place: "world",
    low: [-2.85, 0.95, -10.2],
    high: [-1.55, 2.45, -9],
    leftOutOf: [CityBackdropPlace.SHOP.value, CityBackdropPlace.ARENA.value],
  },
  { motion: CityMotion.BOB.value, place: "world", low: [1.2, 0.55, -9.6], high: [2.4, 1.75, -8.4] },
  { motion: CityMotion.STILL.value, place: "lab", low: [-0.3, 3.14, -1.6], high: [2.1, 5, 0.9] },
  { motion: CityMotion.STILL.value, place: "starters", low: [-2.6, 2.32, -0.32], high: [0, 4.1, -0.12] },
  { motion: CityMotion.STILL.value, place: "starters", low: [0, 2.32, -0.32], high: [2.6, 4.1, -0.12] },
  { motion: CityMotion.STILL.value, place: "starters", low: [-0.95, 2.32, -0.08], high: [0.95, 4.2, 0.14] },
];

const lights: readonly StillLight[] = [
  ...[-1, 1].flatMap((side) =>
    [-0.55, 0.75].map((depth): StillLight => ({
      glow: side < 0 ? CityGlow.RED.value : CityGlow.BLUE.value,
      place: "arena",
      at: [side * 2.35, 2.2, depth * 2.35],
      radius: 0.27,
    })),
  ),
  ...[-1, 1].map((side): StillLight => ({
    glow: CityGlow.AMBER.value,
    place: "shop",
    at: [side * 1.86, 1.35, 1.6],
    radius: 0.42,
  })),
  { glow: CityGlow.RING.value, place: "plaza", at: [0, 0.4, 0], radius: 1.35 },
  { glow: CityGlow.GREEN.value, place: "lab", at: [-2.25, 1.5, 0.7], radius: 0.72 },
  ...[-0.28, 0.05, 0.3].map((x, index): StillLight => ({
    glow: CityGlow.BUBBLE.value,
    place: "lab",
    at: [-2.25 + x, 0.75 + index * 0.2, 1.4],
    radius: 0.13,
  })),
  ...[-1, 1].map((side): StillLight => ({
    glow: CityGlow.GREEN.value,
    place: "lab",
    at: [0.7 + side * 1.56, 2, 0.82],
    radius: 0.34,
  })),
  ...cityLamps.map(([x, z]): StillLight => ({
    glow: CityGlow.AMBER.value,
    place: "world",
    at: [x - trailLampShape.armReach, trailLampShape.postHeight - 0.35, z],
    radius: 0.3,
  })),
];

export const cityStillLife = { cuts, lights } as const;
