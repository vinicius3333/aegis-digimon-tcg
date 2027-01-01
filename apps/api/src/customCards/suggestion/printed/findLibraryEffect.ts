import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";
import { readClauseTemplate } from "#api/customCards/suggestion/readClauseTemplate";
import { GRANTED_EFFECT_LIBRARY } from "#api/engine/effects/interpreter/grantedEffects";

const shortNames: readonly (readonly [string, string])[] = [
  ["[On Play] If this Digimon has a digivolution card, <Blitz>.", "OnPlayBlitzIfHasDigivolutionCard"],
];

const names = new Map(
  [
    ...Object.keys(GRANTED_EFFECT_LIBRARY)
      .filter((name) => name.startsWith("["))
      .map((name) => [name, name] as const),
    ...shortNames.filter(([, name]) => name in GRANTED_EFFECT_LIBRARY),
  ].map(([text, name]) => [getKey(readClauseTemplate({ text, reminders: new Set() })), name]),
);

export function findLibraryEffect(effect: ClauseTemplate): string | undefined {
  return names.get(getKey(effect));
}

function getKey({ template, values }: ClauseTemplate): string {
  return JSON.stringify([template.replace(/\.$/, ""), values]);
}
