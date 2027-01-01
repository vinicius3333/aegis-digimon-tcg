import type { ServerEvent } from "@aegis/shared/protocol/events";
import { findPerk } from "@aegis/shared/roguelike/findPerk";
import { PerkKind } from "@aegis/shared/roguelike/PerkKind";
import { getLogCardName } from "@/game/log/getLogCardName";
import type { Translate } from "@/i18n/translationTypes";

type Params = { event: Extract<ServerEvent, { kind: "perkTriggered" }>; player: string; t: Translate };

export function describePerkTrigger({ event, player, t }: Params): string {
  const { kind, numbers } = findPerk(event.perk)!;
  const perk = t(`perk.${event.perk}.name`);
  if (event.card) {
    return t("log.cardRevealedBy", { player, card: getLogCardName(event.card), source: perk });
  }
  if (event.bonus) {
    return t("perk.log.bonus", { player, perk, bonus: t(`perk.roulette.${event.bonus}`, numbers) });
  }
  return t(kind === PerkKind.ANOMALY.value ? "perk.log.anomaly" : "perk.log.triggered", { player, perk });
}
