import type { CustomCardFacts } from "@aegis/shared/customCards/CustomCardFacts";
import { listTextSections } from "@/customCards/editor/draft/listTextSections";
import { moveEffectLine } from "@/customCards/editor/draft/moveEffectLine";
import { splitEffectLines } from "@/customCards/editor/draft/splitEffectLines";
import { getTextSectionKey } from "@/customCards/editor/effects/getTextSectionKey";
import { Icons } from "@/design/icons";
import { EffectText } from "@/game/EffectText";
import { useTranslation } from "@/i18n/useTranslation";
import "@/customCards/editor/details/details.css";

type Props = { facts: CustomCardFacts; onChange: (change: Partial<CustomCardFacts>) => void };

export function EffectPlaces({ facts, onChange }: Props) {
  const { t } = useTranslation();
  const sections = listTextSections(facts);
  const lines = sections.flatMap((section) =>
    splitEffectLines(facts[section.textKey]).map((text, lineIndex) => ({ section, text, lineIndex })),
  );
  if (sections.length === 1 || lines.length === 0) {
    return null;
  }
  return (
    <details className="cc-effect-places">
      <summary>
        {t("customCards.editor.text.places")}
        <Icons.ChevronDown size={16} />
      </summary>
      <ul>
        {lines.map(({ section, text, lineIndex }, position) => (
          <li key={`${text}-${lines.slice(0, position).filter((line) => line.text === text).length}`}>
            <p>
              <EffectText text={text} />
            </p>
            <select
              className="aegis-field__control"
              aria-label={t("customCards.editor.text.placeOf", { text })}
              value={section.value}
              onChange={(event) => {
                const to = sections.find(({ value }) => value === event.target.value);
                if (to) {
                  onChange(moveEffectLine({ facts, from: section, lineIndex, to }));
                }
              }}
            >
              {sections.map(({ value }) => (
                <option key={value} value={value}>
                  {t(getTextSectionKey(value))}
                </option>
              ))}
            </select>
          </li>
        ))}
      </ul>
    </details>
  );
}
