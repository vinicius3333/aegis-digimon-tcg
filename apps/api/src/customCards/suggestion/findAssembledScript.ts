import { findTimingFrame } from "#api/customCards/suggestion/findTimingFrame";
import { CustomClauseMatch } from "@aegis/shared/customCards/CustomClauseMatch";
import { CustomTextSection } from "@aegis/shared/customCards/CustomTextSection";
import type { ClauseScript } from "#api/customCards/suggestion/ClauseScript";
import { findTemplate } from "#api/customCards/suggestion/findTemplate";
import { getOfficialValues } from "#api/customCards/suggestion/getOfficialValues";
import { getTemplateKey } from "#api/customCards/suggestion/getTemplateKey";
import { normalizeClauseText } from "#api/customCards/suggestion/normalizeClauseText";
import { placeInSection } from "#api/customCards/suggestion/placeInSection";
import { removeDelayLabel } from "#api/customCards/suggestion/printed/removeDelayLabel";
import { restateCasualWording } from "#api/customCards/suggestion/printed/restateCasualWording";
import { printCosts } from "#api/customCards/suggestion/printCosts";
import { readClauseTemplate } from "#api/customCards/suggestion/readClauseTemplate";
import { readCostReduction } from "#api/customCards/suggestion/readCostReduction";
import { readDelayEffect } from "#api/customCards/suggestion/readDelayEffect";
import { readSentenceActions } from "#api/customCards/suggestion/readSentenceActions";
import { readUntimedEffect } from "#api/customCards/suggestion/readUntimedEffect";
import { SentencePart } from "#api/customCards/suggestion/SentencePart";
import { splitTemplateKey } from "#api/customCards/suggestion/splitTemplateKey";
import { CardPlace } from "#api/customCards/suggestion/printed/CardPlace";
import type { TimingFrame } from "#api/customCards/suggestion/TimingFrame";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { TimingGroup } from "#api/customCards/suggestion/TimingGroup";

const stateLostInTrash =
  /\b(?:this digimon's|its) digivolution cards|\b(?:this digimon|it) (?:has (?:#|no\b|a? ?<)|is (?:un)?suspended)|\bdigivolution cards? this digimon has/;

type Params = { index: SuggestionIndex; section: CustomTextSection; text: string };

export function findAssembledScript({ index, section, text: written }: Params): ClauseScript | undefined {
  const text = restateCasualWording(written);
  const { template, values } = readClauseTemplate({ text, reminders: index.reminders });
  const { timing, body, hasLabels } = splitTemplateKey(getTemplateKey({ section, template }));
  const clause = { template: body, values: getOfficialValues({ values, officialNames: index.officialNames }) };
  const sentenceParts = { get: (key: string) => findTemplate({ index, templates: index.sentenceParts, key }) };
  if (section === CustomTextSection.EFFECT.value && !hasLabels) {
    const piece = readUntimedEffect(clause) ?? readCostReduction({ clause, sentenceParts });
    const [effect] = piece?.effects ?? [];
    const actions = effect && printCosts({ text, actions: effect.actions });
    return (
      actions && { match: CustomClauseMatch.COMBINED.value, piece: { effects: [{ ...effect, actions }] }, cardIds: [] }
    );
  }
  const frame = findTimingFrame({ index, section, timing });
  if (frame === undefined) {
    return undefined;
  }
  const isContinuous = frame.group === TimingGroup.CONTINUOUS.value;
  if (isContinuous && section === CustomTextSection.EFFECT.value && body.includes("<delay>")) {
    const piece = readDelayEffect({ clause, frame });
    if (piece) {
      return { match: CustomClauseMatch.COMBINED.value, piece, cardIds: [] };
    }
  }
  const cardPlace = getCardPlace({ section, frame });
  if (cardPlace === CardPlace.TRASH.value && stateLostInTrash.test(body)) {
    return undefined;
  }
  const undelayed = removeDelayLabel({ clause, group: frame.group });
  const found = readSentenceActions({
    context: { cardPlace },
    isOption: section === CustomTextSection.OPTION.value,
    isWholeSentence: true,
    isRestated: text !== normalizeClauseText(written) || undelayed !== undefined,
    sentenceParts,
    part: (isContinuous ? SentencePart.CONTINUOUS_ACTION : SentencePart.ACTION).value,
    clause: undelayed ?? clause,
  });
  const actions = found && printCosts({ text, actions: found.actions });
  return (
    actions && {
      match: CustomClauseMatch.COMBINED.value,
      piece: placeInSection({
        piece: {
          effects: frame.effects.map((effect) => ({
            ...effect,
            ...(undelayed && { keywords: [{ keyword: "Delay", raw: "＜Delay＞" }] }),
            actions,
          })),
        },
        section,
      }),
      cardIds: [...new Set(found.cardIds)],
    }
  );
}

function getCardPlace({ section, frame }: { section: CustomTextSection; frame: TimingFrame }): CardPlace | undefined {
  if (section === CustomTextSection.OPTION.value || section === CustomTextSection.SECURITY.value) {
    return CardPlace.RESOLVING.value;
  }
  return frame.effects.every(({ trigger }) => trigger === "OnDeletion") ? CardPlace.TRASH.value : undefined;
}
