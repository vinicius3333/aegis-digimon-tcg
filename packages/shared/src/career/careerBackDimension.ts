import { BotDifficulty } from "#shared/bot/BotDifficulty";
import { CareerGoalKind } from "#shared/career/CareerGoalKind";
import type { CareerFoe, CareerRegion } from "#shared/career/CareerRegion";
import { Perk } from "#shared/roguelike/Perk";

type Stage = Pick<CareerRegion, "format" | "opens" | "botDifficulty" | "requiresCompleteJourney"> & {
  foe: Omit<CareerFoe, "boss">;
};

const stages: readonly Stage[] = [
  {
    format: "EX9",
    botDifficulty: BotDifficulty.STANDARD.value,
    opens: ["BT22"],
    foe: {
      id: "omnimon",
      name: "Omnimon",
      colors: ["Blue", "Red", "White", "Black"],
      openingLevel: 4,
      anomaly: Perk.GIANT_WAVE.value,
      perk: Perk.DOUBLE_STRIKE.value,
      goal: { kind: CareerGoalKind.KEEP_SECURITY.value, amount: 2 },
    },
  },
  {
    format: "BT22",
    botDifficulty: BotDifficulty.EXPERT.value,
    opens: ["EX10"],
    foe: {
      id: "gallantmon",
      name: "Gallantmon",
      colors: ["Red", "Purple", "White", "Blue"],
      openingLevel: 4,
      security: 6,
      anomaly: Perk.BRAWL.value,
      perk: Perk.IMPACT.value,
      goal: { kind: CareerGoalKind.WIN_BY_TURN.value, amount: 14 },
    },
  },
  {
    format: "EX10",
    botDifficulty: BotDifficulty.EXPERT.value,
    opens: ["BT23"],
    foe: {
      id: "magneticdramon",
      name: "Magneticdramon",
      colors: ["Black"],
      anomaly: Perk.LONG_TURN.value,
      perk: Perk.FORTRESS.value,
      goal: { kind: CareerGoalKind.NO_OPTIONS.value },
    },
  },
  {
    format: "BT23",
    botDifficulty: BotDifficulty.STANDARD.value,
    opens: ["BT24", "EX11"],
    foe: {
      id: "leviamon",
      name: "Leviamon",
      colors: ["Purple"],
      openingLevel: 4,
      security: 6,
      anomaly: Perk.BRAWL.value,
      perk: Perk.TACTICS.value,
      goal: { kind: CareerGoalKind.KEEP_SECURITY.value, amount: 2 },
    },
  },
  {
    format: "EX11",
    botDifficulty: BotDifficulty.STANDARD.value,
    opens: ["AD1"],
    foe: {
      id: "styracomon",
      name: "Styracomon",
      colors: ["Red"],
      security: 6,
      anomaly: Perk.BRAWL.value,
      perk: Perk.SWARM.value,
      goal: { kind: CareerGoalKind.WIN_BY_TURN.value, amount: 14 },
    },
  },
  {
    format: "AD1",
    botDifficulty: BotDifficulty.STANDARD.value,
    opens: ["BT25", "EX12"],
    foe: {
      id: "millenniummon",
      name: "Millenniummon",
      colors: ["Purple", "Red", "Black"],
      openingLevel: 5,
      security: 7,
      anomaly: Perk.ROULETTE.value,
      perk: Perk.POWER.value,
      goal: { kind: CareerGoalKind.NO_TAMERS.value },
    },
  },
  {
    format: "EX12",
    botDifficulty: BotDifficulty.MASTER.value,
    opens: ["BT26"],
    foe: {
      id: "galacticmon",
      name: "Galacticmon",
      colors: ["Black"],
      openingLevel: 5,
      security: 7,
      anomaly: Perk.SURPRISE_BOX.value,
      perk: Perk.RESOURCES.value,
      goal: { kind: CareerGoalKind.KEEP_SECURITY.value, amount: 2 },
    },
  },
  {
    format: "BT26",
    botDifficulty: BotDifficulty.STANDARD.value,
    requiresCompleteJourney: true,
    opens: ["EX13", "BT27"],
    foe: {
      id: "susanoomon",
      name: "Susanoomon",
      colors: ["Yellow", "Red", "Purple", "Blue", "White", "Green"],
      anomaly: Perk.ROULETTE.value,
      perk: Perk.RESOURCES.value,
      goal: { kind: CareerGoalKind.WIN_BY_TURN.value, amount: 14 },
    },
  },
];

const getStageId = (index: number) => `back-dimension-${index + 1}`;

export const careerBackDimension: readonly CareerRegion[] = stages.map(({ foe, ...stage }, index) => ({
  ...stage,
  id: getStageId(index),
  name: "Back Dimension",
  scene: "/career-trail/regions/mount-infinity.webp",
  requires: index === 0 ? "mount-infinity" : getStageId(index - 1),
  optional: true,
  isPostgame: true,
  foes: [{ ...foe, boss: true }],
}));
