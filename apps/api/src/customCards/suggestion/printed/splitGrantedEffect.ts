import type { EffectDurationRef } from "@aegis/shared/effects/ir/durations";
import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { findLibraryEffect } from "#api/customCards/suggestion/printed/findLibraryEffect";
import { foldClause } from "#api/customCards/suggestion/printed/foldClause";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { readPrintedDuration } from "#api/customCards/suggestion/printed/readPrintedDuration";
import { sliceClauseTemplate } from "#api/customCards/suggestion/sliceClauseTemplate";

type GrantedEffect = {
  target: FoldedClause;
  trigger: string | undefined;
  body: ClauseTemplate;
  libraryName: string | undefined;
  duration: EffectDurationRef | undefined;
};

const lasting = String.raw`until [^.",]*?(?:turn ends|turn(?! ends))|for the turn`;
const quoted = new RegExp(
  `^(?:(?<early>${lasting}),? ?)?(?:(?:give |to )(?<given>[^."]+?),?(?: ?give)?|(?<target>[^."]+?),? gains?(?: the following effect(?: (?<middle>${lasting}))?:)?) ?"(?<effect>[^"]+)"[.,]?(?: ?(?<late>${lasting}))?\\.?$`,
  "d",
);
const labelled = /^(?:\[(?<timing>[^\]]+)\] ?)?(?:(?<watch>when this digimon [^",]+), ?)?(?<body>[^"]+)$/d;
const triggers: Readonly<Record<string, string>> = {
  "on deletion": "onDeletionOf",
  "start of your main phase": "StartOfYourMainPhase",
  "when attacking": "whenAttacking",
  "end of your turn": "EndOfYourTurn",
  "end of attack": "EndOfAttack",
  "all turns when this digimon suspends": "whenSuspended",
  " when this digimon deletes an opponent's {cards} in battle and survives": "whenDeletesInBattle",
};

export function splitGrantedEffect(clause: ClauseTemplate): GrantedEffect | undefined {
  const printed = sliceGroups({ clause, pattern: quoted });
  const { target = printed?.given, effect, early, middle, late } = printed ?? {};
  const lasts = [early, middle, late].filter((duration) => duration !== undefined);
  const { timing, watch, body } = (effect && sliceGroups({ clause: effect, pattern: labelled })) ?? {};
  if (!target || !effect || !body || lasts.length > 1) {
    return undefined;
  }
  const [stated] = lasts;
  const watched = watch && foldClause(watch);
  const isPlainRival = !watched?.filters.length || JSON.stringify(watched.filters[0]) === '{"kind":["Digimon"]}';
  const trigger = isPlainRival ? triggers[`${timing?.template ?? ""}${watched ? ` ${watched.text}` : ""}`] : undefined;
  const libraryName = findLibraryEffect(effect);
  const duration = stated && readPrintedDuration({ clause: foldClause(stated) });
  return (trigger || libraryName) && (duration || !stated)
    ? { target: foldClause(target), trigger, body, libraryName, duration }
    : undefined;
}

type SliceParams = { clause: ClauseTemplate; pattern: RegExp };

function sliceGroups({ clause, pattern }: SliceParams): Record<string, ClauseTemplate | undefined> | undefined {
  const groups = pattern.exec(clause.template)?.indices?.groups;
  return (
    groups &&
    Object.fromEntries(
      Object.entries(groups).map(([name, range]) => [
        name,
        range && sliceClauseTemplate({ clause, start: range[0], end: range[1] }),
      ]),
    )
  );
}
