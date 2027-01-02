import type { Perk } from "@aegis/shared/roguelike/Perk";
import type { PerkContext } from "#api/engine/perks/PerkContext";
import { listRescuable } from "#api/engine/perks/listRescuable";

type Params = PerkContext & { perk: Perk; maxLevel: number };

export async function rescueDigimon({ engine, seat, perk, maxLevel }: Params): Promise<void> {
  const candidateInstanceIds = listRescuable({ engine, seat, maxLevel });
  const response = await engine.decisions.request({
    seat,
    kind: "selectCards",
    promptText: "Choose a Digimon to play",
    options: {
      candidateInstanceIds,
      visibleInstanceIds: candidateInstanceIds,
      min: 1,
      max: 1,
      perk,
    },
  });
  const chosen = response.kind === "selectCards" ? response.instanceIds[0] : undefined;
  if (engine.state.gameOver || chosen === undefined || !candidateInstanceIds.includes(chosen)) {
    return;
  }
  await engine.primitives.playInstances([chosen], { payCost: false });
}
