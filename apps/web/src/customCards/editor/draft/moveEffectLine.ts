import type { CustomCardFacts } from "@aegis/shared/customCards/CustomCardFacts";
import { CustomTextSection } from "@aegis/shared/customCards/CustomTextSection";
import type { listTextSections } from "@/customCards/editor/draft/listTextSections";
import { splitEffectLines } from "@/customCards/editor/draft/splitEffectLines";

type TextSection = ReturnType<typeof listTextSections>[number];
type Params = { facts: CustomCardFacts; from: TextSection; lineIndex: number; to: TextSection };

const SECURITY_LABEL = "[Security]";

export function moveEffectLine({ facts, from, lineIndex, to }: Params): Partial<CustomCardFacts> {
  const lines = splitEffectLines(facts[from.textKey]);
  const moved = lines[lineIndex] ?? "";
  const needsLabel = from.value === CustomTextSection.SECURITY.value && !moved.startsWith(SECURITY_LABEL);
  const target = facts[to.textKey]?.trim();
  return {
    [from.textKey]: lines.filter((_line, index) => index !== lineIndex).join("\n"),
    [to.textKey]: [target, needsLabel ? `${SECURITY_LABEL} ${moved}` : moved].filter(Boolean).join("\n"),
  };
}
