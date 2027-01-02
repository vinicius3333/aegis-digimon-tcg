import { ActivePerk } from "@aegis/shared/schema/ActivePerk";
import type { PerkMatchState } from "@aegis/shared/schema/PerkMatchState";
import { drawPerkOffer } from "@aegis/shared/roguelike/drawPerkOffer";
import { holdsLegendary } from "@aegis/shared/roguelike/holdsLegendary";
import { listPerks } from "@aegis/shared/roguelike/listPerks";
import { PerkDraftReason } from "@aegis/shared/roguelike/PerkDraftReason";
import { PerkKind } from "@aegis/shared/roguelike/PerkKind";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import type { PerkContext } from "#api/engine/perks/PerkContext";
import { perkEffects } from "#api/engine/perks/perkEffects";

type Params = PerkContext & { perks: PerkMatchState; reason: PerkDraftReason };

export async function draftPerk({ engine, seat, perks, reason }: Params): Promise<void> {
  const offer = drawOffer({ engine, seat, perks, reason });
  engine.hooks.emit({ kind: "perkDraftStarted", seat, reason });
  const response = await engine.decisions.request({
    seat,
    kind: "chooseOption",
    promptText: "Choose a perk",
    options: {
      choices: [...offer],
      perkDraft: { reason, perks: [...offer], secondsToChoose: roguelikeRules.draftSeconds },
    },
  });
  const perk = offer[response.kind === "chooseOption" ? response.optionIndex : 0] ?? offer[0];
  if (!perk || engine.state.gameOver) {
    return;
  }
  perks.active.push(new ActivePerk().assign({ perk, seat }));
  engine.hooks.emit({ kind: "perkTaken", seat, perk, reason });
  await perkEffects[perk].take?.({ engine, seat });
  await engine.recomputeContinuousEffects();
}

function drawOffer({ engine, seat, perks, reason }: Params) {
  const random = engine.rngForSeat?.(seat);
  if (!random) {
    throw new Error("Perks need the match random stream");
  }
  if (reason === PerkDraftReason.OPENING.value) {
    return drawPerkOffer({ excluded: [], random });
  }
  if (reason === PerkDraftReason.LEVEL.value) {
    const held = perks.active.filter((active) => active.seat === seat).map(({ perk }) => perk);
    const rival = perks.active.filter((active) => active.seat !== seat).map(({ perk }) => perk);
    return drawPerkOffer({ hasLegendary: holdsLegendary(rival) && !holdsLegendary(held), excluded: held, random });
  }
  const kind = PerkKind.COMEBACK.value;
  const useless = listPerks(kind).filter((perk) => perkEffects[perk].hasTarget?.({ engine, seat }) === false);
  return drawPerkOffer({ kind, excluded: useless, random });
}
