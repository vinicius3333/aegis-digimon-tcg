import { CustomTextSection } from "@aegis/shared/customCards/CustomTextSection";
import { composeTimingFrame } from "#api/customCards/suggestion/composeTimingFrame";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import type { EffectFrame, TimingFrame } from "#api/customCards/suggestion/TimingFrame";

const turnLabel = /^link:\[(?:your turn|opponent's turn|all turns)\](?:\[(?:once|twice) per turn\])?$/;
const turnOrPhase = String.raw`your turn|opponent's turn|all turns|(?:start|end) of [^\]]+`;
const zones: readonly { pattern: RegExp; place: Partial<EffectFrame> }[] = [
  { pattern: new RegExp(`^(?:card|option):\\[security\\](?=\\[(?:${turnOrPhase})\\])`), place: { isSecurity: true } },
  {
    pattern: new RegExp(`^(?:card|option):\\[trash\\](?=\\[(?:main|${turnOrPhase})\\])`),
    place: { isFromTrash: true },
  },
  {
    pattern: new RegExp(`^card:\\[breeding\\](?=\\[(?:main|when digivolving|${turnOrPhase})\\])`),
    place: { isBreeding: true },
  },
];

type Params = { index: SuggestionIndex; section: CustomTextSection; timing: string };

export function findTimingFrame({ index, section, timing }: Params): TimingFrame | undefined {
  const learned = index.timingFrames.get(timing);
  if (learned) {
    return learned.effects.length ? learned : undefined;
  }
  const zone = zones.find(({ pattern }) => pattern.test(timing));
  if (zone) {
    const elsewhere = findTimingFrame({ index, section, timing: timing.replace(zone.pattern, "card:") });
    return elsewhere && { ...elsewhere, effects: elsewhere.effects.map((effect) => ({ ...effect, ...zone.place })) };
  }
  if (section === CustomTextSection.SECURITY.value || section === CustomTextSection.OPTION.value) {
    return undefined;
  }
  if (section === CustomTextSection.LINK.value) {
    const onCard = turnLabel.test(timing) && index.timingFrames.get(timing.replace("link:", "card:"));
    if (onCard) {
      return { ...onCard, effects: onCard.effects.map((effect) => ({ ...effect, isLinked: true })) };
    }
  }
  return composeTimingFrame({ section, labels: timing.slice(timing.indexOf(":") + 1) });
}
