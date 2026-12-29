import { CityBackdropPlace } from "@/career/city/backdrop/CityBackdropPlace";
import type { CitySprite } from "@/career/city/backdrop/CitySprite";

const leaves: readonly CitySprite[] = [
  { kind: "leaf", x: 6, y: 22, size: 0.8, delay: -2 },
  { kind: "leaf", x: 34, y: 12, size: 0.7, delay: -7 },
  { kind: "leaf", x: 58, y: 26, size: 0.9, delay: -10 },
];
const snow: readonly CitySprite[] = Array.from({ length: 16 }, (_, index) => ({
  kind: "flake",
  x: (index * 37) % 100,
  y: (index * 13) % 30,
  size: 0.45 + (index % 3) * 0.15,
  delay: -((index * 2.3) % 24),
}));

export const citySprites: Readonly<Record<CityBackdropPlace, readonly CitySprite[]>> = {
  [CityBackdropPlace.RANKED.value]: [
    { kind: "confetti", x: 22, y: 8, size: 0.7, delay: -1 },
    { kind: "confetti", x: 31, y: 3, size: 0.6, delay: -6 },
    { kind: "confetti", x: 40, y: 10, size: 0.7, delay: -10 },
    { kind: "confetti", x: 52, y: 5, size: 0.6, delay: -3 },
    { kind: "confetti", x: 64, y: 9, size: 0.7, delay: -12 },
  ],
  [CityBackdropPlace.ARENA.value]: [],
  [CityBackdropPlace.STANDINGS.value]: [],
  [CityBackdropPlace.SHOP.value]: [
    { kind: "leaf", x: -130, y: -20, size: 6, delay: -2 },
    { kind: "leaf", x: -20, y: 40, size: 5, delay: -8 },
    { kind: "leaf", x: 110, y: -30, size: 6, delay: -12 },
  ],
  [CityBackdropPlace.LAB.value]: [],
  [CityBackdropPlace.DECKS.value]: [
    { kind: "leaf", x: -120, y: 60, size: 12, delay: -5 },
    { kind: "leaf", x: 20, y: -20, size: 10, delay: -3 },
    { kind: "leaf", x: 150, y: -30, size: 9, delay: -7 },
    { kind: "cube", x: 128, y: 30, size: 22, delay: 0 },
    { kind: "cube", x: -196, y: 96, size: 28, delay: -4 },
    { kind: "cube", x: 170, y: 118, size: 20, delay: -8 },
  ],
  [CityBackdropPlace.NATIVE_FOREST.value]: leaves,
  [CityBackdropPlace.DRILL_TUNNEL.value]: [],
  [CityBackdropPlace.GREAT_CANYON.value]: leaves,
  [CityBackdropPlace.MISTY_TREES.value]: leaves,
  [CityBackdropPlace.FACTORIAL_TOWN.value]: [],
  [CityBackdropPlace.FREEZELAND.value]: snow,
  [CityBackdropPlace.GEAR_SAVANNA.value]: leaves,
  [CityBackdropPlace.MOUNT_INFINITY.value]: [],
  [CityBackdropPlace.BACK_DIMENSION.value]: [],
  [CityBackdropPlace.CALM.value]: [
    { kind: "cube", x: 21, y: 6, size: 2.2, delay: 0 },
    { kind: "cube", x: 56, y: 5, size: 1.8, delay: -5 },
    { kind: "cube", x: 80, y: 7, size: 2, delay: -8 },
    { kind: "leaf", x: 30, y: 4, size: 0.8, delay: -2 },
    { kind: "leaf", x: 45, y: 6, size: 0.7, delay: -6 },
    { kind: "leaf", x: 66, y: 4, size: 0.8, delay: -10 },
  ],
};
