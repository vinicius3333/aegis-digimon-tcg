import type { CardDefinition } from "@aegis/shared/cards/types";
import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { useEffect, useRef, useState } from "react";
import { CareerCardFace } from "@/career/CareerCardFace";
import { useTranslation } from "@/i18n/useTranslation";

const PAGE_SIZE = 60;

type Props = { cards: readonly CardDefinition[]; owned: CareerCounts; onSelect: (cardId: string) => void };

export function CareerCardGrid({ cards, owned, onSelect }: Props) {
  const { t } = useTranslation();
  const [pages, setPages] = useState(1);
  const sentinel = useRef<HTMLLIElement>(null);
  const shown = cards.slice(0, pages * PAGE_SIZE);
  const hasMore = shown.length < cards.length;

  useEffect(() => {
    if (!hasMore || !sentinel.current) {
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setPages((count) => count + 1);
      }
    });
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [hasMore, pages]);

  return (
    <ul className="career-card-grid" data-pad="start">
      {shown.map(({ cardId }) => {
        const copies = owned[cardId] ?? 0;
        return (
          <li key={cardId}>
            <button
              type="button"
              data-pad="details"
              aria-haspopup="dialog"
              data-missing={copies === 0 || undefined}
              onClick={() => onSelect(cardId)}
            >
              <CareerCardFace cardId={cardId} />
              {copies > 0 ? (
                <span className="career-card-grid__count">×{copies}</span>
              ) : (
                <span className="aegis-sr-only">{t("career.cards.showMissing")}</span>
              )}
            </button>
          </li>
        );
      })}
      {hasMore ? <li ref={sentinel} className="career-card-grid__more" aria-hidden="true" /> : null}
    </ul>
  );
}
