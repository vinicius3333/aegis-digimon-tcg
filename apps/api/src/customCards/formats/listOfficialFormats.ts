import type { CardDefinition } from "@aegis/shared/cards/types";
import { CustomTextSection } from "@aegis/shared/customCards/CustomTextSection";
import { collectFormats } from "#api/customCards/formats/collectFormats";
import type { OfficialFormat } from "#api/customCards/formats/OfficialFormat";
import { getSuggestionCatalog } from "#api/customCards/suggestion/getSuggestionCatalog";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";

const { EFFECT, INHERITED, SECURITY, OPTION, LINK } = CustomTextSection;

export function listOfficialFormats({ reminders }: Pick<SuggestionIndex, "reminders">): OfficialFormat[] {
  const texts = getSuggestionCatalog().cards.flatMap((card) =>
    listSectionTexts(card).map((printed) => ({ cardId: card.cardId, ...printed })),
  );
  return collectFormats({ reminders, texts });
}

function listSectionTexts(card: CardDefinition): Pick<OfficialFormat, "section" | "text">[] {
  return [
    { section: EFFECT.value, text: card.effectText ?? "" },
    { section: INHERITED.value, text: card.inheritedEffectText ?? "" },
    { section: SECURITY.value, text: card.securityEffectText ?? "" },
    { section: OPTION.value, text: card.optionEffect ?? "" },
    { section: LINK.value, text: card.linkEffect ?? "" },
  ];
}
