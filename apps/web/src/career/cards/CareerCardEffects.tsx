import { getCardDefinition } from "@aegis/shared/cards/registry";
import { EffectText } from "@/game/EffectText";
import { CardTextField } from "@/i18n/CardTextField";
import { I18nContext } from "@/i18n/I18nContext";
import { readableEffectText } from "@/screens/CardDetailDrawer";
import { useCardFaceTranslation } from "@/screens/cardLanguage/useCardFaceTranslation";

type Props = { cardId: string; artId?: string };

export function CareerCardEffects({ cardId, artId }: Props) {
  const translation = useCardFaceTranslation({ artId: artId ?? cardId });
  const card = getCardDefinition(cardId);
  const { t } = translation;
  const effects = [
    { title: t("library.mainEffect"), text: card?.effectText },
    { title: t("library.optionEffect"), text: card?.optionEffect },
    { title: t("library.inheritedEffect"), text: card?.inheritedEffectText },
    { title: t("library.linkEffect"), text: card?.linkEffect, field: CardTextField.LINK.value },
    { title: t("library.securityEffect"), text: card?.securityEffectText },
  ];
  return (
    <I18nContext.Provider value={translation}>
      {effects.map(({ title, text, field }) =>
        text ? (
          <section key={title} className="career-card-window__effect">
            <h3>{title}</h3>
            <p>
              <EffectText cardId={cardId} text={readableEffectText(text)} field={field} inspector bulletLines />
            </p>
          </section>
        ) : null,
      )}
    </I18nContext.Provider>
  );
}
