import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { RestrictAction } from "@aegis/shared/effects/ir/actions/restrictions";
import type { DisableTiming } from "@aegis/shared/effects/ir/actions/statics";
import type { EffectDurationRef } from "@aegis/shared/effects/ir/durations";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { readUnaffectedChange } from "#api/customCards/suggestion/printed/readUnaffectedChange";
import { repeatTarget } from "#api/customCards/suggestion/printed/repeatTarget";

type Params = { change: FoldedClause; target: Target; duration: EffectDurationRef };
type Limit = Pick<
  RestrictAction,
  "restriction" | "byOpponentEffectsOnly" | "byEffectsOnly" | "exceptInBattle" | "fromSourceKind"
>;

const byOpponent = " by your opponent's effects";
const limits: Readonly<Record<string, Limit>> = {
  attack: { restriction: "attack" },
  "attack or block": { restriction: "attackOrBlock" },
  "attack players": { restriction: "attackPlayers" },
  "attack a player": { restriction: "attackPlayers" },
  block: { restriction: "block" },
  suspend: { restriction: "suspend" },
  unsuspend: { restriction: "unsuspend" },
  "unsuspend during their unsuspend phase": { restriction: "unsuspendDuringOwnUnsuspendPhase" },
  "unsuspend during the unsuspend phase": { restriction: "unsuspendDuringUnsuspendPhase" },
  "unsuspend in the unsuspend phase": { restriction: "unsuspendDuringUnsuspendPhase" },
  digivolve: { restriction: "digivolve" },
  "activate [when digivolving] effects": { restriction: "cannotActivateWhenDigivolving" },
  "be attacked": { restriction: "cantBeAttacked" },
  "be blocked": { restriction: "cantBeBlocked" },
  "be suspended": { restriction: "beSuspended" },
  "be unsuspended": { restriction: "unsuspend" },
  "be deleted": { restriction: "beDeleted" },
  "be deleted in battle": { restriction: "beDeletedInBattle" },
  "be deleted by battle": { restriction: "beDeletedInBattle" },
  "be deleted other than in battle": { restriction: "beDeleted", exceptInBattle: true },
  "be deleted other than by battle": { restriction: "beDeleted", exceptInBattle: true },
  "be deleted by effects": { restriction: "beDeleted", byEffectsOnly: true },
  "be returned to hands or decks": { restriction: "beReturned" },
  "have its dp reduced": { restriction: "dpImmune" },
};
const guarded: ReadonlySet<string> = new Set(["be deleted", "be returned to hands or decks", "have its dp reduced"]);
const timings: Readonly<Record<string, DisableTiming>> = {
  "[when digivolving]": "whenDigivolving",
  "[when attacking]": "whenAttacking",
  "[on play]": "onPlay",
  "[on deletion]": "onDeletion",
};
const ownLeave =
  /^leave the battle area other than by (?:deletion|your effects or by deletion|deletion or (?:by )?your effects)$/;
const disabled = /^activate (\[[a-z ]+\])(?: (?:or|and) (\[[a-z ]+\]))? effects$/;

export function readPrintedLimit({ change, target, duration }: Params): Action[] | undefined {
  const unaffected = readUnaffectedChange(change);
  if (unaffected) {
    return createLimit({ limit: unaffected, target, duration });
  }
  const text = change.text
    .replace(/^can't /, "")
    .replace(/\bto (?:the )?hands? or (?:the )?decks?\b/, "to hands or decks")
    .replace(/\bhave their (dp|stacked cards)\b/, "have its $1")
    .replace(/ by their effects$/, byOpponent);
  const actions = splitLimits(text).map((limit, position) =>
    readLimit({ text: limit, target: position > 0 ? repeatTarget(target) : target, duration }),
  );
  const known = actions.filter((limited) => limited !== undefined);
  return known.length === actions.length ? known.flat() : undefined;
}

function splitLimits(text: string): string[] {
  if (text in limits || ownLeave.test(text) || disabled.test(text)) {
    return [text];
  }
  const source = text.endsWith(byOpponent) ? byOpponent : "";
  const parts = text
    .slice(0, text.length - source.length)
    .replace("hands or decks", "hands/decks")
    .split(/,? or /)
    .map((part) => part.replace("hands/decks", "hands or decks"));
  return parts.map((part, position) => {
    const isPassive =
      position > 0 && parts[0]?.startsWith("be ") && /^(?:deleted|returned|attacked|blocked|suspended)\b/.test(part);
    return `${isPassive ? "be " : ""}${part}${source}`;
  });
}

type LimitParams = { text: string; target: Target; duration: EffectDurationRef };

function readLimit({ text, target, duration }: LimitParams): Action[] | undefined {
  const isLive = target.count === "all" && duration !== "permanent";
  const [, first = "", second] = disabled.exec(text) ?? [];
  const names = [first, ...(second ? [second] : [])].map((name) => timings[name]);
  const known = names.filter((name) => name !== undefined);
  if (known.length === names.length && (second || first !== "[when digivolving]")) {
    return [
      {
        kind: "DisableTimingEffect",
        target,
        timings: known,
        duration,
        ...(isLive && { whileMatchesTargetFilter: true }),
      },
    ];
  }
  if (ownLeave.test(text)) {
    return target.count === 1 ? [keepInBattleArea({ text, target, duration })] : undefined;
  }
  const isForeign = text.endsWith(byOpponent);
  const plain = isForeign ? text.slice(0, -byOpponent.length) : text;
  if (isForeign && plain === "have its stacked cards trashed") {
    return [{ kind: "StackTrashLock", target, duration, ...(isLive && { includeLaterEntrants: true }) }];
  }
  if (isForeign && plain === "have its stacked cards returned to hands or decks") {
    return createLimit({ limit: { restriction: "stackReturn", byOpponentEffectsOnly: true }, target, duration });
  }
  const limit = limits[plain];
  return limit && (!isForeign || guarded.has(plain))
    ? createLimit({ limit: { ...limit, ...(isForeign && { byOpponentEffectsOnly: true }) }, target, duration })
    : undefined;
}

type CreateParams = { limit: Limit; target: Target; duration: EffectDurationRef };

function createLimit({ limit, target, duration }: CreateParams): RestrictAction[] {
  if (target.count !== "all" || duration === "permanent") {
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

function keepInBattleArea({ text, target, duration }: LimitParams): Action {
  return duration === "permanent"
    ? {
        kind: "Replacement",
        event: "wouldLeavePlay",
        mode: "prevent",
        target,
        ...(text.includes("your effects") && { leaveCause: "otherThanYourEffect" }),
        exceptDeletion: true,
        optional: false,
      }
    : { kind: "GrantStatic", target, grant: "cantLeaveExceptByOwnerOrDeletion", duration };
}
