import type { SimilarOfficialClause } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
import { findNearestValue } from "@aegis/shared/customCards/script/findNearestValue";
import { printFormatVariation } from "#api/customCards/formats/printFormatVariation";
import { listClauseWords } from "#api/customCards/suggestion/listClauseWords";
import { normalizeClauseText } from "#api/customCards/suggestion/normalizeClauseText";
import { restateCasualWording } from "#api/customCards/suggestion/printed/restateCasualWording";
import type { WordingRewrite } from "#api/customCards/suggestion/printed/WordingRewrite";
import { readClauseTemplate } from "#api/customCards/suggestion/readClauseTemplate";
import { removeReminderTexts } from "#api/customCards/suggestion/removeReminderTexts";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { suggestionLimits } from "#api/customCards/suggestion/suggestionLimits";

type Params = {
  index: Pick<SuggestionIndex, "reminders" | "wordingsByWord">;
  text: string;
  similar: readonly SimilarOfficialClause[];
  isRead: (text: string) => boolean;
};

const unlimitedChange =
  /\b((?:gets?|gains?) (?:[+-]\d{4,5} dp|<[^<>]{1,40}>(?:(?:, ?| and )<[^<>]{1,40}>){0,5}))(?! ?(?:for (?:the|this) |until ))(?: the turn\b)?/gi;
const securityWithoutOwner = /\bthe (?=(?:top|bottom)(?: \d+)? security cards?\b)/gi;
const connectives =
  /^(?:an?|and|any|by|cards?|digimon|each|for|from|has|have|in|into|is|are|it|its|of|on|or|s|the|their|them|then|this|to|traits?|with|would)$/;
const unclearWordings: readonly WordingRewrite[] = [
  [unlimitedChange, "$1 for the turn"],
  [unlimitedChange, "$1 until your opponent's turn ends"],
  [securityWithoutOwner, "your "],
  [securityWithoutOwner, "your opponent's "],
];

export function listIntendedTexts({ index, text, similar, isRead }: Params): string[] {
  const written = normalizeClauseText(text);
  if (written.length > suggestionLimits.intendedTextLengthMax) {
    return [];
  }
  const spelled = correctSpelling({ text: written, wordingsByWord: index.wordingsByWord });
  const bases = [...new Set([spelled, restateCasualWording(spelled)])];
  const corrected = [
    ...(spelled !== written && isRead(spelled) ? [spelled] : []),
    ...unclearWordings.flatMap(
      ([pattern, replacement]) =>
        bases
          .map((base) => base.replace(pattern, replacement as string))
          .filter((candidate) => !bases.includes(candidate))
          .find(isRead) ?? [],
    ),
  ];
  const intended =
    corrected.length > 0
      ? corrected
      : similar.flatMap(({ text: wording }) => {
          const filled = useOwnValues({ text: spelled, wording, reminders: index.reminders });
          return filled !== undefined &&
            countSentences(filled) <= countSentences(spelled) &&
            isClose({ text: spelled, wording: filled }) &&
            isRead(filled)
            ? filled
            : [];
        });
  const distinct = new Map(intended.map((candidate) => [candidate.toLowerCase().replace(/[\s.]/g, ""), candidate]));
  return [...distinct.values()]
    .slice(0, suggestionLimits.intendedTextsMax)
    .map((candidate) => (text.includes("＜") ? candidate.replaceAll("<", "＜").replaceAll(">", "＞") : candidate));
}

function correctSpelling({ text, wordingsByWord }: { text: string } & Pick<SuggestionIndex, "wordingsByWord">): string {
  const words = [...wordingsByWord.keys()].filter((word) => /^[a-z]{3,}$/.test(word));
  return text.replace(/\[[^\]]*\]|<[^>]*>|[a-z]{3,}/gi, (word) => {
    if (/^[[<]/.test(word) || wordingsByWord.has(word.toLowerCase())) {
      return word;
    }
    const nearest = findNearestValue({ value: word, candidates: words }) ?? word;
    return /^[A-Z]/.test(word) ? nearest.charAt(0).toUpperCase() + nearest.slice(1) : nearest;
  });
}

type WordingParams = { text: string; wording: string };

function useOwnValues({
  text,
  wording,
  reminders,
}: WordingParams & Pick<SuggestionIndex, "reminders">): string | undefined {
  const { values } = readClauseTemplate({ text, reminders });
  const official = readClauseTemplate({ text: wording, reminders });
  const hasSameKinds =
    values.length === official.values.length &&
    values.every((value, position) => typeof value === typeof official.values[position]);
  return hasSameKinds
    ? normalizeClauseText(
        printFormatVariation({
          format: { text: removeReminderTexts({ text: wording, reminders }), ...official },
          newValues: values,
          reminders,
        }),
      )
    : undefined;
}

function countSentences(text: string): number {
  return text.replace(/\.\s*$/, "").split(/\.\s/).length;
}

function isClose({ text, wording }: WordingParams): boolean {
  const words = listClauseWords(text);
  const others = listClauseWords(wording);
  const shared = [...words].filter((word) => others.has(word));
  const changed = [...words, ...others].filter((word) => !words.has(word) || !others.has(word));
  return (
    changed.every((word) => connectives.test(word)) &&
    shared.length / (shared.length + changed.length) >= suggestionLimits.intendedSimilarityMin
  );
}
