import { PerkKind } from "#shared/roguelike/PerkKind";
import type { Keyword } from "#shared/effects/ir/keywords";

export const Perk = {
  ASSAULT: {
    name: "ASSAULT",
    value: "assault",
    kind: PerkKind.MAIN.value,
    keywords: ["Rush", "Jamming"],
    numbers: {},
  },
  FORTRESS: {
    name: "FORTRESS",
    value: "fortress",
    kind: PerkKind.MAIN.value,
    keywords: ["Blocker", "Reboot"],
    numbers: {},
  },
  DOUBLE_STRIKE: {
    name: "DOUBLE_STRIKE",
    value: "double-strike",
    kind: PerkKind.MAIN.value,
    keywords: ["SecurityAttack", "Jamming"],
    numbers: { checks: 1 },
  },
  POWER: { name: "POWER", value: "power", kind: PerkKind.MAIN.value, keywords: [], numbers: { dp: 3000 } },
  FAST_EVOLUTION: {
    name: "FAST_EVOLUTION",
    value: "fast-evolution",
    kind: PerkKind.MAIN.value,
    keywords: [],
    numbers: { cost: 2 },
  },
  RESOURCES: {
    name: "RESOURCES",
    value: "resources",
    kind: PerkKind.MAIN.value,
    keywords: [],
    numbers: { cards: 1, memory: 1 },
  },
  SWARM: {
    name: "SWARM",
    value: "swarm",
    kind: PerkKind.MAIN.value,
    keywords: ["Alliance"],
    numbers: { cost: 2 },
  },
  TACTICS: {
    name: "TACTICS",
    value: "tactics",
    kind: PerkKind.MAIN.value,
    keywords: [],
    numbers: { cost: 2, memory: 2 },
  },
  REBIRTH: {
    name: "REBIRTH",
    value: "rebirth",
    kind: PerkKind.MAIN.value,
    keywords: ["Fortitude", "Retaliation"],
    numbers: {},
  },
  IMPACT: {
    name: "IMPACT",
    value: "impact",
    kind: PerkKind.MAIN.value,
    keywords: ["Piercing"],
    numbers: { dp: 3000 },
  },
  RECOVERY: {
    name: "RECOVERY",
    value: "recovery",
    kind: PerkKind.COMEBACK.value,
    keywords: ["Recovery"],
    numbers: { cards: 2 },
  },
  DE_DIGIVOLVE: {
    name: "DE_DIGIVOLVE",
    value: "de-digivolve",
    kind: PerkKind.COMEBACK.value,
    keywords: ["DeDigivolve"],
    numbers: { levels: 2 },
  },
  ALL_OUT: {
    name: "ALL_OUT",
    value: "all-out",
    kind: PerkKind.COMEBACK.value,
    keywords: [],
    numbers: { memory: 3, dp: 5000 },
  },
  RESCUE: { name: "RESCUE", value: "rescue", kind: PerkKind.COMEBACK.value, keywords: [], numbers: { level: 5 } },
  FULL_HAND: {
    name: "FULL_HAND",
    value: "full-hand",
    kind: PerkKind.COMEBACK.value,
    keywords: [],
    numbers: { cards: 4, memory: 3 },
  },
  SHOCKWAVE: {
    name: "SHOCKWAVE",
    value: "shockwave",
    kind: PerkKind.COMEBACK.value,
    keywords: [],
    numbers: { level: 4 },
  },
  FULL_CHARGE: {
    name: "FULL_CHARGE",
    value: "full-charge",
    kind: PerkKind.LEGENDARY.value,
    keywords: [],
    numbers: { memory: 7 },
  },
  LITTLE_GIANTS: {
    name: "LITTLE_GIANTS",
    value: "little-giants",
    kind: PerkKind.LEGENDARY.value,
    keywords: ["Rush", "SecurityAttack", "Jamming"],
    numbers: { level: 4, dp: 3000, checks: 1 },
  },
  FINAL_FORM: {
    name: "FINAL_FORM",
    value: "final-form",
    kind: PerkKind.LEGENDARY.value,
    keywords: ["SecurityAttack"],
    numbers: { level: 6, cost: 3, checks: 1 },
  },
  LONG_TURN: {
    name: "LONG_TURN",
    value: "long-turn",
    kind: PerkKind.ANOMALY.value,
    keywords: [],
    numbers: { memory: 3 },
  },
  BRAWL: { name: "BRAWL", value: "brawl", kind: PerkKind.ANOMALY.value, keywords: [], numbers: {} },
  SURPRISE_BOX: {
    name: "SURPRISE_BOX",
    value: "surprise-box",
    kind: PerkKind.ANOMALY.value,
    keywords: [],
    numbers: { level: 4 },
  },
  ROULETTE: {
    name: "ROULETTE",
    value: "roulette",
    kind: PerkKind.ANOMALY.value,
    keywords: [],
    numbers: { cards: 2, memory: 2, security: 1 },
  },
  GIANT_WAVE: {
    name: "GIANT_WAVE",
    value: "giant-wave",
    kind: PerkKind.ANOMALY.value,
    keywords: [],
    numbers: { turns: 3, level: 4 },
  },
  GIANTS_HOUR: {
    name: "GIANTS_HOUR",
    value: "giants-hour",
    kind: PerkKind.ANOMALY.value,
    keywords: ["Rush"],
    numbers: { level: 6, cost: 7 },
  },
} as const satisfies Record<
  string,
  {
    name: string;
    value: string;
    kind: PerkKind;
    keywords: readonly Keyword[];
    numbers: Readonly<Record<string, number>>;
  }
>;

export type Perk = (typeof Perk)[keyof typeof Perk]["value"];
