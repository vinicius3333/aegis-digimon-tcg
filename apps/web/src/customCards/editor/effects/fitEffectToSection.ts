import { CustomTextSection } from "@aegis/shared/customCards/CustomTextSection";
import { isFaceUpSecuritySentence } from "@aegis/shared/customCards/isFaceUpSecuritySentence";
import { validateCustomScript } from "@aegis/shared/customCards/script/validateCustomScript";
import type { CardEffect } from "@aegis/shared/effects/ir/card";
import { getEffectSection } from "@/customCards/editor/effects/getEffectSection";
import { isMainSecuritySentence } from "@/customCards/editor/effects/isMainSecuritySentence";

type Params = { effect: CardEffect; isDual: boolean; section: CustomTextSection; sentence: string };

const SECTION_MARKS: Partial<Record<CustomTextSection, Partial<CardEffect>>> = {
  [CustomTextSection.EFFECT.value]: {},
  [CustomTextSection.INHERITED.value]: { isInherited: true },
  [CustomTextSection.LINK.value]: { isLinked: true },
};

export function fitEffectToSection({ effect, isDual, section, sentence }: Params): CardEffect | undefined {
  if (!validateCustomScript({ effects: [effect] }).isValid) {
    return undefined;
  }
  const ownSection = getEffectSection({
    effect,
    isDual,
    isSecurityInMainText: isMainSecuritySentence({ section, text: sentence }),
    isFaceUpInSecurityText: section === CustomTextSection.SECURITY.value && isFaceUpSecuritySentence(sentence),
  });
  if (ownSection === section) {
    return effect;
  }
  const marks = SECTION_MARKS[section];
  const isPlaced = effect.isSecurity || effect.isBreeding || effect.isFromTrash || effect.isFromHand;
  if (!marks || !SECTION_MARKS[ownSection] || isPlaced || effect.trigger === "Security") {
    return undefined;
  }
  const { isInherited: _, isLinked: __, ...unmarked } = effect;
  return { ...unmarked, ...marks };
}
