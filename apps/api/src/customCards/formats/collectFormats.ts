import type { CustomTextSection } from "@aegis/shared/customCards/CustomTextSection";
import type { OfficialFormat } from "#api/customCards/formats/OfficialFormat";
import { getTemplateKey } from "#api/customCards/suggestion/getTemplateKey";
import { readClauseTemplate } from "#api/customCards/suggestion/readClauseTemplate";
import { splitCardText } from "#api/customCards/suggestion/splitCardText";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";

type PrintedText = { cardId: string; section: CustomTextSection; text: string };
type Params = Pick<SuggestionIndex, "reminders"> & { texts: readonly PrintedText[] };

export function collectFormats({ reminders, texts }: Params): OfficialFormat[] {
  const formats = new Map<string, OfficialFormat>();
  for (const { cardId, section, text } of texts) {
    for (const clause of splitCardText(text)) {
      const { template, values } = readClauseTemplate({ text: clause.text, reminders });
      const key = getTemplateKey({ section, template });
      const known = formats.get(key);
      if (known === undefined) {
        formats.set(key, { key, section, template, values, text: clause.text, cardIds: [cardId] });
      } else if (!known.cardIds.includes(cardId)) {
        known.cardIds.push(cardId);
      }
    }
  }
  return [...formats.values()];
}
