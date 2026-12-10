import { useEffect, useState } from "react";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { CardZoomPreview } from "@/design/CardZoomPreview";
import { useBoardHoverZoom } from "@/game/piece/useBoardHoverZoom";
/* The row of cards an opponent's effect revealed, held centre-screen the way a played card
   is (ZoneShowcase). A deck card turned face-up never reaches the viewer's state, so this is
   the one place the viewer sees those cards before they move on. */

import { CardFull } from "../design/cards";
import { useTranslation } from "../i18n";
import { useCardOpener } from "./cardLinks";
import type { RevealShowcase as RevealShowcaseModel, RevealShowcaseCard } from "./match/present/revealShowcases";

const REVEAL_CARD_WIDTH = 150;

export function RevealShowcase({
  showcase,
  cardDetailOpen = false,
  onHoldChange,
}: {
  showcase: RevealShowcaseModel;
  cardDetailOpen?: boolean;
  onHoldChange?: (held: boolean) => void;
}) {
  const getCardName = useTranslatedCardName();
  const { t } = useTranslation();
  const openCard = useCardOpener();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  const [openedDetail, setOpenedDetail] = useState(false);
  const zoomPoint = useBoardHoverZoom(hoveredIndex === null ? null : `${showcase.key}:${hoveredIndex}`);
  const detailOpenFromRow = openedDetail && cardDetailOpen;
  const held = hoveredIndex !== null || focused || detailOpenFromRow;

  useEffect(() => {
    if (!cardDetailOpen) setOpenedDetail(false);
  }, [cardDetailOpen]);

  useEffect(() => {
    onHoldChange?.(held);
  }, [held, onHoldChange]);

  useEffect(() => () => onHoldChange?.(false), [onHoldChange]);

  const source = showcase.sourceCardId === undefined ? undefined : getCardName(showcase.sourceCardId);
  const caption = showcase.outcome
    ? source === undefined
      ? t("showcase.opponentTook")
      : t("showcase.opponentTookWith", { source })
    : source === undefined
      ? t("showcase.opponentRevealed")
      : t("showcase.opponentRevealedWith", { source });
  const open = (card: RevealShowcaseCard) => {
    if (!openCard) return;
    setHoveredIndex(null);
    setOpenedDetail(true);
    openCard(card.cardId, card.artId);
  };
  const hoveredCard = hoveredIndex === null ? undefined : showcase.cards[hoveredIndex];
  return (
    <div
      className="battle-showcase battle-showcase--reveal"
      data-outcome={showcase.outcome || undefined}
      data-held={held || undefined}
      data-testid="reveal-showcase"
      role="status"
    >
      <figure className="battle-showcase__frame">
        <ol className="battle-showcase__row">
          {showcase.cards.map((card, index) => {
            const outcomeLabel = showcase.outcome
              ? t(card.taken ? "showcase.addedToHand" : "showcase.notTaken")
              : undefined;
            const name = getCardName(card.cardId);
            return (
              <li
                key={`${index}-${card.cardId}`}
                className="battle-showcase__art"
                data-taken={showcase.outcome ? Boolean(card.taken) : undefined}
              >
                <button
                  type="button"
                  className="battle-showcase__card"
                  aria-label={outcomeLabel ? `${name}: ${outcomeLabel}` : name}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") setHoveredIndex(index);
                  }}
                  onPointerLeave={() => setHoveredIndex((current) => (current === index ? null : current))}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  onClick={() => open(card)}
                >
                  <CardFull cardId={card.cardId} artId={card.artId} width={REVEAL_CARD_WIDTH} zoomOnHover={false} />
                </button>
                {outcomeLabel ? (
                  <span className="battle-showcase__outcome" aria-hidden="true">
                    {outcomeLabel}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
        <figcaption className="battle-showcase__caption">{caption}</figcaption>
      </figure>
      {hoveredCard && zoomPoint ? (
        <CardZoomPreview
          cardId={hoveredCard.cardId}
          artId={hoveredCard.artId}
          x={zoomPoint.x}
          y={zoomPoint.y}
          fallbackIndex={0}
        />
      ) : null}
    </div>
  );
}
