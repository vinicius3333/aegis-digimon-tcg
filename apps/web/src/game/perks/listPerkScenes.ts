import type { ServerEvent } from "@aegis/shared/protocol/events";
import { Perk } from "@aegis/shared/roguelike/Perk";
import type { PerkCue } from "@/game/perks/PerkCue";

export function listPerkScenes(events: readonly ServerEvent[]): PerkCue["event"][] {
  return events.filter(
    (event): event is PerkCue["event"] =>
      event.kind === "perkTaken" ||
      (event.kind === "perkTriggered" &&
        (event.card !== undefined || event.bonus !== undefined || event.perk === Perk.GIANT_WAVE.value)),
  );
}
