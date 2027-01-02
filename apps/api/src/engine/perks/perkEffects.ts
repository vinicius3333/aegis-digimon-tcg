import { Perk } from "@aegis/shared/roguelike/Perk";
import { CardKind, EffectDuration } from "@aegis/shared/schema/enums";
import type { Permanent } from "@aegis/shared/schema/Permanent";
import { definitionOf } from "#api/engine/cards/cardData";
import type { EvoCostMatch, PlayCostFacts } from "#api/engine/effects/modifiers";
import { drawCards } from "#api/engine/gameEngine/turnFlow";
import { grantPerkKeywords } from "#api/engine/perks/grantPerkKeywords";
import { listDigimon } from "#api/engine/perks/listDigimon";
import { listRescuable } from "#api/engine/perks/listRescuable";
import { listSmallDigimon } from "#api/engine/perks/listSmallDigimon";
import { offerGiantAttack } from "#api/engine/perks/offerGiantAttack";
import { openSurpriseBox } from "#api/engine/perks/openSurpriseBox";
import { PerkCallbackKind } from "#api/engine/perks/PerkCallbackKind";
import type { PerkContext } from "#api/engine/perks/PerkContext";
import type { PerkCostTarget } from "#api/engine/perks/PerkCostTarget";
import type { PerkEffect } from "#api/engine/perks/PerkEffect";
import { raiseGiantWave } from "#api/engine/perks/raiseGiantWave";
import { rescueDigimon } from "#api/engine/perks/rescueDigimon";
import { spinRoulette } from "#api/engine/perks/spinRoulette";

const { ASSAULT, FORTRESS, DOUBLE_STRIKE, POWER, FAST_EVOLUTION, RESOURCES, SWARM, TACTICS, REBIRTH, IMPACT } = Perk;
const { RECOVERY, DE_DIGIVOLVE, ALL_OUT, RESCUE, FULL_HAND, SHOCKWAVE } = Perk;
const { FULL_CHARGE, LITTLE_GIANTS, FINAL_FORM } = Perk;
const { LONG_TURN, BRAWL, SURPRISE_BOX, ROULETTE, GIANT_WAVE, GIANTS_HOUR } = Perk;

export const perkEffects: Record<Perk, PerkEffect> = {
  [ASSAULT.value]: {
    applyAura: (context) => grantPerkKeywords({ ...context, keywords: ASSAULT.keywords }),
  },
  [FORTRESS.value]: {
    applyAura: (context) => grantPerkKeywords({ ...context, keywords: FORTRESS.keywords }),
  },
  [DOUBLE_STRIKE.value]: {
    applyAura: (context) =>
      grantPerkKeywords({ ...context, keywords: DOUBLE_STRIKE.keywords, checks: DOUBLE_STRIKE.numbers.checks }),
  },
  [POWER.value]: {
    applyAura: ({ engine, seat }) => {
      raiseDp({ engine, digimon: listDigimon({ engine, seat }), dp: POWER.numbers.dp });
      engine.primitives.modifySecurityDp(seat, POWER.numbers.dp, { continuous: true });
    },
  },
  [FAST_EVOLUTION.value]: {
    applyAura: (context) => cutDigivolveCost({ ...context, cost: FAST_EVOLUTION.numbers.cost }),
  },
  [RESOURCES.value]: {
    startTurn: async ({ engine, seat }) => {
      await drawCards(engine, seat, RESOURCES.numbers.cards);
      engine.memory.addMemoryForSeat(seat, RESOURCES.numbers.memory, "perk");
    },
  },
  [SWARM.value]: {
    applyAura: (context) => {
      grantPerkKeywords({ ...context, keywords: SWARM.keywords });
      cutPlayCost({ ...context, kinds: [CardKind.Digimon], cost: SWARM.numbers.cost });
    },
  },
  [TACTICS.value]: {
    applyAura: applyTactics,
    startTurn: ({ engine, seat }) => engine.memory.addMemoryForSeat(seat, TACTICS.numbers.memory, "perk"),
  },
  [REBIRTH.value]: {
    hasTarget: (context) => hasRescuable({ ...context, maxLevel: REBIRTH.numbers.level }),
    startTurn: (context) => rescueDigimon({ ...context, perk: REBIRTH.value, maxLevel: REBIRTH.numbers.level }),
  },
  [IMPACT.value]: {
    applyAura: (context) => {
      grantPerkKeywords({ ...context, keywords: IMPACT.keywords });
      openEveryTarget(context);
      if (context.engine.state.turnSeat === context.seat) {
        raiseDp({ ...context, digimon: listDigimon(context), dp: IMPACT.numbers.dp });
      }
    },
  },
  [RECOVERY.value]: {
    take: async ({ engine, seat }) => {
      await engine.primitives.recoverToSecurity(seat, RECOVERY.numbers.cards);
    },
  },
  [DE_DIGIVOLVE.value]: {
    take: async ({ engine, seat }) => {
      for (const { permanentId } of listDigimon({ engine, seat: seat === 0 ? 1 : 0 })) {
        await engine.primitives.deDigivolve(permanentId, DE_DIGIVOLVE.numbers.levels, { byEffectSeat: seat });
      }
    },
  },
  [ALL_OUT.value]: {
    take: ({ engine, seat }) => {
      engine.memory.addMemoryForSeat(seat, ALL_OUT.numbers.memory, "perk");
      engine.primitives.modifyPlayerDP(seat, ALL_OUT.numbers.dp, EffectDuration.UntilEachTurnEnd, {
        sourceSeat: seat,
      });
    },
  },
  [RESCUE.value]: {
    hasTarget: (context) => hasRescuable({ ...context, maxLevel: RESCUE.numbers.level }),
    take: (context) => rescueDigimon({ ...context, perk: RESCUE.value, maxLevel: RESCUE.numbers.level }),
  },
  [FULL_HAND.value]: {
    take: async ({ engine, seat }) => {
      await drawCards(engine, seat, FULL_HAND.numbers.cards);
      engine.memory.addMemoryForSeat(seat, FULL_HAND.numbers.memory, "perk");
    },
  },
  [SHOCKWAVE.value]: {
    hasTarget: (context) => listShockwaveTargets(context).length > 0,
    take: async (context) => {
      await context.engine.primitives.returnToHand(listShockwaveTargets(context), { byEffectSeat: context.seat });
    },
  },
  [FULL_CHARGE.value]: {
    startTurn: ({ engine, seat }) => {
      if (engine.memory.memoryFor(seat) < FULL_CHARGE.numbers.memory) {
        engine.memory.setMemoryForSeat(seat, FULL_CHARGE.numbers.memory, "perk");
      }
    },
  },
  [LITTLE_GIANTS.value]: { applyAura: applyLittleGiants },
  [FINAL_FORM.value]: { applyAura: applyFinalForm },
  [LONG_TURN.value]: {
    applyAura: ({ engine, seat }) => engine.primitives.setTurnEndMinMemory?.(seat, LONG_TURN.numbers.memory),
  },
  [BRAWL.value]: { applyAura: openEveryTarget },
  [SURPRISE_BOX.value]: { startTurn: openSurpriseBox },
  [ROULETTE.value]: { startTurn: spinRoulette },
  [GIANT_WAVE.value]: { startTurn: raiseGiantWave },
  [GIANTS_HOUR.value]: {
    applyAura: (context) => {
      grantPerkKeywords({
        ...context,
        digimon: listBigDigimon({ ...context, minLevel: GIANTS_HOUR.numbers.level }),
        keywords: GIANTS_HOUR.keywords,
      });
      cutPlayCost({
        ...context,
        kinds: [CardKind.Digimon],
        cost: GIANTS_HOUR.numbers.cost,
        minLevel: GIANTS_HOUR.numbers.level,
      });
    },
    play: offerGiantAttack,
  },
};

type CutCostParams = PerkContext & { cost: number; minLevel?: number };

function cutPlayCost({ engine, cost, seat, kinds, minLevel = 0 }: CutCostParams & Pick<PerkCostTarget, "kinds">): void {
  const payload: PerkCostTarget = { seat, minLevel, kinds };
  const matches = engine.runtimeCallbacks.create<(facts: PlayCostFacts) => boolean>({
    key: PerkCallbackKind.PLAY_COST_MATCH.value,
    payload,
  });
  engine.primitives.changePlayCost(matches, -cost, { continuous: true });
}

function cutDigivolveCost({ engine, cost, seat, minLevel = 0 }: CutCostParams): void {
  const payload: PerkCostTarget = { seat, minLevel, kinds: [CardKind.Digimon] };
  const matches = engine.runtimeCallbacks.create<(match: EvoCostMatch) => boolean>({
    key: PerkCallbackKind.DIGIVOLVE_COST_MATCH.value,
    payload,
  });
  engine.primitives.changeEvoCost(matches, -cost, { continuous: true });
}

type RaiseDpParams = Pick<PerkContext, "engine"> & { digimon: readonly Permanent[]; dp: number };

function raiseDp({ engine, digimon, dp }: RaiseDpParams): void {
  for (const { permanentId } of digimon) {
    engine.primitives.modifyDP(permanentId, dp, EffectDuration.UntilEachTurnEnd, { continuous: true });
  }
}

function openEveryTarget(context: PerkContext): void {
  for (const { permanentId } of listDigimon(context)) {
    context.engine.primitives.grantCanAttackUnsuspended(permanentId, EffectDuration.UntilEachTurnEnd);
  }
}

function applyLittleGiants(context: PerkContext): void {
  const { level, dp, checks } = LITTLE_GIANTS.numbers;
  const digimon = listDigimon(context).filter(({ topCard }) => (definitionOf(topCard!).level ?? Infinity) <= level);
  grantPerkKeywords({ ...context, digimon, keywords: LITTLE_GIANTS.keywords, checks });
  raiseDp({ ...context, digimon, dp });
}

function applyFinalForm(context: PerkContext): void {
  const { level, cost, checks } = FINAL_FORM.numbers;
  const { engine } = context;
  const digimon = listBigDigimon({ ...context, minLevel: level });
  grantPerkKeywords({ ...context, digimon, keywords: FINAL_FORM.keywords, checks });
  for (const { permanentId } of digimon) {
    for (const restriction of ["cantBeBlocked", "beDeletedInBattle"] as const) {
      engine.primitives.restrict(permanentId, restriction, EffectDuration.UntilEachTurnEnd, { continuous: true });
    }
  }
  cutDigivolveCost({ ...context, cost, minLevel: level });
}

function applyTactics({ engine, seat }: PerkContext): void {
  cutPlayCost({ engine, seat, kinds: [CardKind.Option, CardKind.Tamer], cost: TACTICS.numbers.cost });
  for (const card of engine.state.players[seat]?.hand ?? []) {
    engine.primitives.waiveColorRequirement(card.instanceId, EffectDuration.UntilEachTurnEnd);
  }
}

function listBigDigimon({ minLevel, ...context }: PerkContext & { minLevel: number }): Permanent[] {
  return listDigimon(context).filter(({ topCard }) => (definitionOf(topCard!).level ?? 0) >= minLevel);
}

function hasRescuable(params: PerkContext & { maxLevel: number }): boolean {
  return listRescuable(params).length > 0;
}

function listShockwaveTargets({ engine, seat }: PerkContext): string[] {
  return listSmallDigimon({ engine, seat: seat === 0 ? 1 : 0, maxLevel: SHOCKWAVE.numbers.level });
}
