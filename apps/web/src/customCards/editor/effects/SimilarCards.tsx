import { getCardDefinition } from "@aegis/shared/cards/registry";
import type { SimilarOfficialClause } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
import { CustomCardFace } from "@/customCards/components/CustomCardFace";
import { compareWording } from "@/customCards/editor/effects/compareWording";
import { WordChange } from "@/customCards/editor/effects/WordChange";
import { Icons } from "@/design/icons";
import { Button } from "@/design/primitives";
import { EffectText } from "@/game/EffectText";
import { useTranslation } from "@/i18n/useTranslation";
import "@/customCards/editor/effects/effects.css";

type Props = {
  sentence: string;
  cards: readonly SimilarOfficialClause[];
  isDisabled: boolean;
  onOpenCard: (cardId: string) => void;
  onUseText: (wording: string) => void;
  onCopyEffect?: (script: string) => void;
};

export function SimilarCards({ sentence, cards, isDisabled, onOpenCard, onUseText, onCopyEffect }: Props) {
  const { t } = useTranslation();
  return (
    <ul className="cc-similar-cards" aria-label={t("customCards.editor.clause.wordings")}>
      {cards.map(({ text, cardIds: [cardId], script }) => {
        const pieces = compareWording({ sentence, wording: text });
        const ownWords = pieces.flatMap((piece) => (piece.change === WordChange.REMOVED.value ? [piece.text] : []));
        return (
          <li key={text}>
            {cardId ? (
              <button
                type="button"
                aria-label={t("customCards.editor.clause.openCard", { card: cardId })}
                onClick={() => onOpenCard(cardId)}
              >
                <CustomCardFace cardId={cardId} />
              </button>
            ) : null}
            <div>
              {cardId ? (
                <b>
                  {getCardDefinition(cardId)?.nameEn} <code>{cardId}</code>
                </b>
              ) : null}
              <p>
                {pieces
                  .filter(({ change }) => change !== WordChange.REMOVED.value)
                  .map((piece, index) => {
                    const isAdded = piece.change === WordChange.ADDED.value;
                    const Words = isAdded ? "mark" : "span";
                    return (
                      <span key={index}>
                        {index > 0 ? " " : null}
                        <Words>
                          {isAdded ? (
                            <span className="aegis-sr-only">{t("customCards.editor.clause.added")} </span>
                          ) : null}
                          <EffectText text={piece.text} />
                        </Words>
                      </span>
                    );
                  })}
              </p>
              {ownWords.length > 0 ? (
                <small>{t("customCards.editor.clause.onlyYours", { words: ownWords.join(" · ") })}</small>
              ) : null}
              {onCopyEffect && script !== undefined ? (
                <Button
                  size="sm"
                  icon={Icons.Copy}
                  disabled={isDisabled}
                  aria-label={t("customCards.editor.clause.startNamed", { wording: text })}
                  onClick={() => onCopyEffect(script)}
                >
                  {t("customCards.editor.clause.start")}
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isDisabled}
                  aria-label={t("customCards.editor.clause.useNamed", { wording: text })}
                  onClick={() => onUseText(text)}
                >
                  {t("customCards.editor.clause.use")}
                </Button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
