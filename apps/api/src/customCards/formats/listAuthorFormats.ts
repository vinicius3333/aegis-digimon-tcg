import { CustomTextSection } from "@aegis/shared/customCards/CustomTextSection";
import { authorTexts } from "#api/customCards/formats/authorTexts";
import { collectFormats } from "#api/customCards/formats/collectFormats";
import type { OfficialFormat } from "#api/customCards/formats/OfficialFormat";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";

const cardId = "author";

export function listAuthorFormats({ reminders }: Pick<SuggestionIndex, "reminders">): OfficialFormat[] {
  const texts = authorTexts.flatMap(({ written }) =>
    Object.values(CustomTextSection).map(({ value: section, textKey }) => ({
      cardId,
      section,
      text: written[textKey] ?? "",
    })),
  );
  return collectFormats({ reminders, texts });
}
