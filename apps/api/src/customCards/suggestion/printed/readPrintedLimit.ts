import type { RestrictAction } from "@aegis/shared/effects/ir/actions/restrictions";
import type { EffectDurationRef } from "@aegis/shared/effects/ir/durations";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";

type Params = { text: string; target: Target; duration: EffectDurationRef };
type Limit = Pick<RestrictAction, "restriction" | "byOpponentEffectsOnly">;

const limits: Readonly<Record<string, Limit>> = {
  attack: { restriction: "attack" },
  "attack or block": { restriction: "attackOrBlock" },
  "attack players": { restriction: "attackPlayers" },
  "attack a player": { restriction: "attackPlayers" },
  block: { restriction: "block" },
  suspend: { restriction: "suspend" },
  unsuspend: { restriction: "unsuspend" },
  digivolve: { restriction: "digivolve" },
  "be blocked": { restriction: "cantBeBlocked" },
  "be deleted in battle": { restriction: "beDeletedInBattle" },
  "be deleted by your opponent's effects": { restriction: "beDeleted", byOpponentEffectsOnly: true },
  "be returned to hands or decks": { restriction: "beReturned" },
  "be returned to hands or decks by your opponent's effects": {
    restriction: "beReturned",
    byOpponentEffectsOnly: true,
  },
};

export function readPrintedLimit({ text, target, duration }: Params): RestrictAction[] | undefined {
  const limit =
    limits[text.replace(/^can't /, "").replace(/\bto (?:the )?hand or (?:the )?deck\b/, "to hands or decks")];
  if (!limit) {
    return undefined;
  }
  const isLive = target.count === "all" && duration !== "permanent";
  if (!isLive) {
    return [{ kind: "Restrict", target, ...limit, duration }];
  }
  const restrictions = limit.restriction === "attackOrBlock" ? (["attack", "block"] as const) : [limit.restriction];
  return restrictions.map((restriction) => ({
    kind: "Restrict",
    target,
    ...limit,
    restriction,
    duration,
    whileMatchesTargetFilter: true,
  }));
}
