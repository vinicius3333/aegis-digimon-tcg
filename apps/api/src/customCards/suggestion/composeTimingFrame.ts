import { CustomTextSection } from "@aegis/shared/customCards/CustomTextSection";
import { readPrintedTiming } from "@aegis/shared/customCards/readPrintedTiming";
import type { EffectFrequency } from "@aegis/shared/effects/ir/triggers";
import type { EffectFrame, TimingFrame } from "#api/customCards/suggestion/TimingFrame";
import { TimingGroup } from "#api/customCards/suggestion/TimingGroup";

type Params = { section: CustomTextSection; labels: string };

const limits: Readonly<Record<string, EffectFrequency>> = {
  "[once per turn]": "OncePerTurn",
  "[twice per turn]": "TwicePerTurn",
};
const cardTriggers: Readonly<Record<string, EffectFrame>> = {
  "[counter]": { trigger: "Counter" },
  "[main]": { trigger: "Main" },
  "[security]": { trigger: "Security", isSecurity: true },
};

export function composeTimingFrame({ section, labels }: Params): TimingFrame | undefined {
  const isLinked = section === CustomTextSection.LINK.value;
  const [limit = ""] = /\[(?:once|twice) per turn\]$/.exec(labels) ?? [];
  const frequency = limits[limit];
  const printed = labels.slice(0, labels.length - limit.length).match(/\[[^\]]+\]/g) ?? [];
  const effects = [...new Set(printed)].flatMap((label): EffectFrame[] => {
    const own = isLinked ? undefined : cardTriggers[label];
    const triggers = own ? [] : (readPrintedTiming(label)?.triggers ?? []);
    return own ? [own] : triggers.map((trigger) => ({ trigger }));
  });
  return effects.length > 0 && effects.length === printed.length
    ? {
        group: TimingGroup.TRIGGERED.value,
        effects: effects.map((effect) => ({
          ...effect,
          ...(frequency && { frequency }),
          ...(frequency && effects.length > 1 && { sharedUseKey: "ir-shared-0" }),
          ...(isLinked && { isLinked }),
        })),
      }
    : undefined;
}
