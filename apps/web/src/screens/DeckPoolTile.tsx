import { formatCopyLimit, formatRestrictionLabel, type DeckFormat } from "@aegis/shared/deckFormat";
import { findCardArtForLanguage } from "@aegis/shared/cards/findCardArtForLanguage";
import { CardFull } from "@/design/cards";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";
import { useCardImageLanguage } from "@/screens/cardLanguage/useCardImageLanguage";
import { DeckCardMenuButton } from "@/screens/DeckCardMenuButton";
import { DeckCopyCount } from "@/screens/DeckCopyCount";
import { DeckMissingTag } from "@/screens/DeckMissingTag";
import { useCardMenuGesture } from "@/screens/useCardMenuGesture";

type Props = {
  cardId: string;
  format: DeckFormat;
  inDeck: number;
  owned: number;
  isMax: boolean;
  isDisabled: boolean;
  hasPairConflict: boolean;
  onAdd: () => void;
  onRemove: () => void;
  onMenu: () => void;
};

export function DeckPoolTile({
  cardId,
  format,
  inDeck,
  owned,
  isMax,
  isDisabled,
  hasPairConflict,
  onAdd,
  onRemove,
  onMenu,
}: Props) {
  const { t } = useTranslation();
  const language = useCardImageLanguage();
  const name = useTranslatedCardName()(cardId);
  const gesture = useCardMenuGesture({ onMenu });
  const restriction = hasPairConflict ? t("deck.pairBadge") : formatRestrictionLabel(cardId, format);
  const isMissing = owned === 0;
  const missingCount = Math.max(0, inDeck - owned);
  const isFull = isMax && missingCount === 0;
  const tag = restriction ?? (isFull ? t("common.max") : undefined);
  const opensMenu = isMissing || missingCount > 0;
  return (
    <div className="deck-pool-tile" data-pool-card={cardId} data-missing={isMissing || undefined}>
      <button
        type="button"
        className="deck-pool-tile__art"
        aria-haspopup={opensMenu ? "dialog" : undefined}
        aria-label={[opensMenu ? name : `${t("common.add")} ${name}`, t("deck.copiesInDeck", { count: inDeck }), tag]
          .filter(Boolean)
          .join(", ")}
        onClick={opensMenu ? onMenu : onAdd}
        {...gesture}
      >
        <CardFull
          cardId={cardId}
          artId={findCardArtForLanguage({ cardId, language })?.artId}
          width={132}
          dim={isMissing || formatCopyLimit(cardId, format) === 0}
        />
      </button>
      {restriction ? <em className="deck-pool-tile__tag">{restriction}</em> : null}
      <DeckMissingTag count={missingCount} />
      <div className="deck-card-keys">
        {inDeck > 0 ? (
          <button type="button" aria-label={`${t("common.remove")} ${name}`} disabled={isDisabled} onClick={onRemove}>
            −
          </button>
        ) : null}
        <DeckCopyCount inDeck={inDeck} owned={owned} isFull={isFull} />
        <DeckCardMenuButton name={name} onMenu={onMenu} />
      </div>
    </div>
  );
}
