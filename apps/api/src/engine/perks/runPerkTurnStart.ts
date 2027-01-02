import type { PerkMatchState } from "@aegis/shared/schema/PerkMatchState";
import type { Seat } from "@aegis/shared/schema/enums";
import { PerkDraftReason } from "@aegis/shared/roguelike/PerkDraftReason";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import type { GameEngine } from "#api/engine/GameEngine";
import { draftPerk } from "#api/engine/perks/draftPerk";
import { listPerksInPlay } from "#api/engine/perks/listPerksInPlay";
import { perkEffects } from "#api/engine/perks/perkEffects";

type Params = { engine: GameEngine };

type SeatParams = { perks: PerkMatchState; seat: Seat };

export async function runPerkTurnStart({ engine }: Params): Promise<void> {
  const { perks, turnSeat, turnCount } = engine.state;
  if (!perks) {
    return;
  }
  const trailing = turnCount === 1 ? findTrailingSeat(perks) : undefined;
  if (trailing !== undefined && countDrafts({ perks, seat: trailing }) < roguelikeRules.comebackSecurity.length) {
    await draftPerk({ engine, perks, seat: trailing, reason: PerkDraftReason.LEVEL.value });
  }
  if (isComebackOwed({ engine, perks, seat: turnSeat })) {
    perks.comebackDrafts[turnSeat] = countDrafts({ perks, seat: turnSeat }) + 1;
    await draftPerk({ engine, perks, seat: turnSeat, reason: PerkDraftReason.COMEBACK.value });
  }
  for (const { perk } of listPerksInPlay(engine.state).filter(({ seat }) => seat === turnSeat)) {
    const { startTurn, hasTarget } = perkEffects[perk];
    if (startTurn && !engine.state.gameOver && hasTarget?.({ engine, seat: turnSeat }) !== false) {
      if (perk !== perks.anomaly) {
        engine.hooks.emit({ kind: "perkTriggered", seat: turnSeat, perk });
      }
      await startTurn({ engine, seat: turnSeat });
    }
  }
}

function findTrailingSeat(perks: PerkMatchState): Seat | undefined {
  const lead = perks.active.reduce((sum, { seat }) => sum + (seat === 0 ? 1 : -1), 0);
  if (lead === 0) {
    return undefined;
  }
  return lead > 0 ? 1 : 0;
}

function countDrafts({ perks, seat }: SeatParams): number {
  return perks.comebackDrafts[seat] ?? 0;
}

function isComebackOwed({ engine, perks, seat }: Params & SeatParams): boolean {
  const security = engine.state.players[seat]?.security.length ?? 0;
  const earned = roguelikeRules.comebackSecurity.filter((limit) => security <= limit).length;
  return countDrafts({ perks, seat }) < earned;
}
