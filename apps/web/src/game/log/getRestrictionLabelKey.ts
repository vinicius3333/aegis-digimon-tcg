import type { EffectTargetOutcome } from "@aegis/shared/protocol/EffectTargetOutcome";
import type { RestrictionLabelKey } from "@/game/fieldBadges";

type RestrictionOutcome = Extract<EffectTargetOutcome, { restriction: string }>;

const LABELS = new Map<string, RestrictionLabelKey>([
  ["attack", "game.restriction.cannotAttack"],
  ["attackPlayers", "game.restriction.cannotAttackPlayers"],
  ["attackTargetChange", "game.restriction.attackTargetLocked"],
  ["block", "game.restriction.cannotBlock"],
  ["suspend", "game.restriction.cannotSuspend"],
  ["beSuspended", "game.restriction.cannotSuspend"],
  ["unsuspend", "game.restriction.cannotUnsuspendAtAll"],
  ["unsuspendDuringUnsuspendPhase", "game.restriction.cannotUnsuspend"],
  ["unsuspendDuringOwnUnsuspendPhase", "game.restriction.cannotUnsuspend"],
  ["digivolve", "game.restriction.cannotDigivolve"],
  ["cannotActivateWhenDigivolving", "game.restriction.cannotActivateWhenDigivolving"],
  ["beDeletedInBattle", "game.restriction.protectedFromBattleDeletion"],
]);

const OPPONENT_EFFECT_LABELS = new Map<string, RestrictionLabelKey>([
  ["beAffected", "game.restriction.immuneToOpponentEffects"],
  ["beDeleted", "game.restriction.protectedFromEffectDeletion"],
  ["beReturned", "game.restriction.protectedFromEffectReturn"],
  ["stackReturn", "game.restriction.protectedFromStackReturn"],
  ["dpImmune", "game.restriction.protectedFromDpReduction"],
  ["cantBeDeDigivolved", "game.restriction.protectedFromDeDigivolve"],
]);

export function getRestrictionLabelKey({
  restriction,
  byOpponentEffectsOnly,
  fromSourceKind,
}: RestrictionOutcome): RestrictionLabelKey | undefined {
  if (fromSourceKind !== undefined) {
    return undefined;
  }
  return LABELS.get(restriction) ?? (byOpponentEffectsOnly ? OPPONENT_EFFECT_LABELS.get(restriction) : undefined);
}
