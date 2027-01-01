import { CardKind, Zone, EffectDuration, requireCardDefinition, CardInstance, type Seat } from "@aegis/shared";
import { extractCardAt, insertCard } from "../../state/access.js";
import { isTimingActivationDisabled } from "../timingActivation.js";
import type { Primitives } from "../EffectContext.js";

import type { PrimitivesContext } from "./context.js";

/**
 * Drawing, memory, and the ledgers that restrict either.
 */

export function createResourcesVerbs(pc: PrimitivesContext) {
  const {
    engine,
    continuous,
    continuousOpt,
    currentHandAddProvenance,
    durationForTarget,
    effectSeatStack,
    effectSourceKindsStack,
    player,
    subTriggers,
  } = pc;

  const draw = async (
    seat: Seat,
    n: number,
    opts?: { excludeInstanceIds?: readonly string[]; drawReason?: "digivolution" },
  ): Promise<CardInstance[]> => {
    const p = player(seat);
    const drawn: CardInstance[] = [];
    const excluded = new Set(opts?.excludeInstanceIds ?? []);
    for (let i = 0; i < n; i++) {
      const drawIndex = p.deck.findIndex((card) => !excluded.has(card.instanceId));
      const top = drawIndex < 0 ? undefined : extractCardAt(p, Zone.Deck, drawIndex);
      if (top === undefined) break; // deck-out; loss handled by security-and-win-check
      top.faceUp = true; // now in hand, visible to its owner
      insertCard(p, Zone.Hand, top);
      drawn.push(top);
    }
    if (drawn.length > 0) {
      engine.emit({
        kind: "cardsMoved",
        instanceIds: drawn.map((c) => c.instanceId),
        from: Zone.Deck,
        to: Zone.Hand,
        handAddition: "draw",
        seat,
        ...(opts?.drawReason ? { drawReason: opts.drawReason } : {}),
      });
      // An effect Draw is an effect-driven hand addition ("when an effect adds cards to
      // your opponent's hand"/"...your hand"). The normal draw-phase draw routes through
      // GameEngine.drawCards, not this fx.draw, so it does not fire here. The digivolution
      // bonus draw is a rule draw even when an effect digivolves (Q2862).
      if (opts?.drawReason === "digivolution") return drawn;
      const addedToHand = {
        instanceIds: drawn.map((c) => c.instanceId),
        byEffect: currentHandAddProvenance(),
      };
      await engine.fireSubTrigger?.("whenEffectAddsToOpponentHand", { effectAddedToHandSeat: seat, addedToHand });
      await engine.fireSubTrigger?.("whenEffectAddsToHand", { effectAddedToHandSeat: seat, addedToHand });
      if (subTriggers.subscriptionsFor("whenEffectDraws").length > 0) {
        await engine.fireSubTrigger?.("whenEffectDraws", { drawingSeat: seat });
      }
    }
    return drawn;
  };

  const gainMemory = (amount: number): void => {
    engine.memory.gainMemory(amount, "gainMemory");
  };

  const gainMemoryForSeat = (seat: Seat, amount: number, opts?: { isTamerEffect?: boolean }): void => {
    engine.memory.addMemoryForSeat(seat, amount, "gainMemory", {
      isTamerEffect: opts?.isTamerEffect ?? false,
    });
  };

  const fireWhenEffectGainsMemory = (seat: Seat): Promise<void> | undefined =>
    subTriggers.subscriptionsFor("whenEffectGainsMemory").length > 0
      ? engine.fireSubTrigger?.("whenEffectGainsMemory", { memoryGainingSeat: seat })
      : undefined;

  const restrictMemoryGain = (seat: Seat, duration: EffectDuration): void => {
    continuous.addMemoryGainPolicy(seat, duration, continuousOpt());
  };

  const restrictCostReduction = (
    seat: Seat,
    costType: "play" | "digivolve" | "all",
    duration: EffectDuration,
  ): void => {
    continuous.addCostReductionBlock(seat, costType, duration, continuousOpt());
  };

  const restrictUnsuspendedDigivolve: Primitives["restrictUnsuspendedDigivolve"] = (seat, sourceSeat, duration) => {
    continuous.addUnsuspendedDigivolveProhibition(seat, sourceSeat, duration);
  };

  const restrictPlay: Primitives["restrictPlay"] = (
    seat,
    sourceSeat,
    match,
    mode,
    duration,
    byEffectOnly,
    provenance,
  ) => {
    continuous.addPlayProhibition(seat, sourceSeat, match, mode, duration, {
      ...continuousOpt(),
      byEffectOnly,
      ...provenance,
    });
  };

  const isPlayProhibited: Primitives["isPlayProhibited"] = (seat, cardId, mode, fromZone) => {
    const def = requireCardDefinition(cardId);
    // CR 4-6: a DUAL used as an Option has Option information, not its Digimon kind/DP.
    // Keep genuine Option prohibitions and the original definition on actual play/move paths.
    const activeDefinition =
      mode === "useOption"
        ? {
            ...def,
            kinds: [CardKind.Option],
            colors: def.optionColorRequirements ?? def.colors,
            dp: 0,
            level: undefined,
          }
        : def;
    return continuous.isPlayBlocked(seat, activeDefinition, mode === "useOption" ? "play" : mode, true, fromZone);
  };

  const disableSecurityEffect: Primitives["disableSecurityEffect"] = (attackerPermanentId, sourceKind, duration) => {
    continuous.addSecurityEffectDisable(attackerPermanentId, sourceKind, duration, continuousOpt());
  };

  const disableSecurityEffectsForSeat: Primitives["disableSecurityEffectsForSeat"] = (
    attackerSeat,
    sourceKind,
    duration,
  ) => {
    continuous.addSecurityEffectDisableForSeat(attackerSeat, sourceKind, duration, continuousOpt());
  };

  const disableTimingEffect: Primitives["disableTimingEffect"] = (permanentId, timings, duration) => {
    continuous.addEffectTimingDisable(permanentId, timings, durationForTarget(permanentId, duration), {
      ...continuousOpt(),
      originSeat: effectSeatStack.at(-1) ?? engine.controllerSeat(),
      sourceKinds: effectSourceKindsStack.at(-1) ?? [],
    });
  };
  const disableTimingEffectsForPlayer: NonNullable<Primitives["disableTimingEffectsForPlayer"]> = (
    seat,
    timings,
    duration,
    matches,
  ) => {
    const ownerSeat = effectSeatStack.at(-1) ?? engine.controllerSeat();
    continuous.addPlayerEffectTimingDisable(seat, ownerSeat, timings, duration, matches, {
      ...continuousOpt(),
      sourceKinds: effectSourceKindsStack.at(-1) ?? [],
    });
  };
  const isTimingEffectDisabled: NonNullable<Primitives["isTimingEffectDisabled"]> = (permanentId, timing) =>
    isTimingActivationDisabled(continuous, permanentId, timing);

  const declareWinner = (seat: Seat): void => {
    if (engine.win) engine.win.declareWinner(seat, "effect");
  };

  const setMemory = (value: number): void => {
    engine.memory.setMemory(value, "setMemory");
  };

  const setMemoryForSeat: Primitives["setMemoryForSeat"] = (seat, value): void => {
    engine.memory.setMemoryForSeat(seat, value, "setMemory");
  };

  const announceSuppressedDpModifier: NonNullable<Primitives["announceSuppressedDpModifier"]> = (
    permanentId,
    delta,
  ) => {
    engine.emit({ kind: "dpModifierApplied", permanentId, delta });
  };

  return {
    draw,
    gainMemory,
    gainMemoryForSeat,
    fireWhenEffectGainsMemory,
    restrictMemoryGain,
    restrictCostReduction,
    restrictUnsuspendedDigivolve,
    restrictPlay,
    isPlayProhibited,
    disableSecurityEffect,
    disableSecurityEffectsForSeat,
    disableTimingEffect,
    disableTimingEffectsForPlayer,
    isTimingEffectDisabled,
    declareWinner,
    setMemory,
    setMemoryForSeat,
    announceSuppressedDpModifier,
  };
}
