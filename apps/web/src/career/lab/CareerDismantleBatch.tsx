import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { CareerDialog } from "@/career/shell/CareerDialog";
import { useState } from "react";
import { CareerCardFace } from "@/career/CareerCardFace";
import type { CareerHeap } from "@/career/lab/CareerHeap";
import { CareerButton } from "@/career/shell/CareerButton";
import { HudAmount } from "@/career/shell/HudAmount";
import { HudIcon } from "@/career/shell/HudIcon";
import type { Translate } from "@/i18n/translationTypes";
import { useTranslation } from "@/i18n/useTranslation";

const FAN_CARDS = 3;

type Props = { heaps: CareerHeap[]; onAdd: (cards: CareerCounts) => void; onClose: () => void };

export function CareerDismantleBatch({ heaps, onAdd, onClose }: Props) {
  const { t, locale } = useTranslation();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const selected = heaps.filter((heap) => selectedIds.includes(heap.id));
  const count = selected.reduce((sum, heap) => sum + heap.count, 0);
  const value = selected.reduce((sum, heap) => sum + heap.value, 0).toLocaleString(locale);

  function toggle(id: string) {
    setSelectedIds((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));
  }

  return (
    <CareerDialog className="career-batch" title={t("career.lab.batch")} onClose={onClose}>
      <div className="career-dialog__scroll">
        <p>{t("career.lab.batchHint")}</p>
        {heaps.length === 0 ? <p className="career-desk__text">{t("career.lab.nothing")}</p> : null}
        <ul className="career-dismantle">
          {heaps.map((heap) => (
            <li key={heap.id}>
              <label>
                <input
                  type="checkbox"
                  checked={selectedIds.includes(heap.id)}

                  onChange={() => toggle(heap.id)}
                />
                <span className="career-fan" aria-hidden="true">
                  {Object.keys(heap.cards)
                    .slice(0, FAN_CARDS)
                    .map((cardId) => (
                      <CareerCardFace key={cardId} cardId={cardId} decorative />
                    ))}
                </span>
                <span className="career-dismantle__copy">
                  <strong aria-hidden="true">{getHeapName({ heap, t })}</strong>
                  <span className="aegis-sr-only">{getHeapLabel({ heap, t })}</span>
                  <small>
                    <HudAmount
                      icon="card"
                      size={16}
                      value={heap.count.toLocaleString(locale)}
                      label={t("career.lab.count", { count: heap.count.toLocaleString(locale) })}
                    />
                    <HudAmount
                      icon="data"
                      size={16}
                      value={`+${heap.value.toLocaleString(locale)}`}
                      label={t("career.data", { count: heap.value.toLocaleString(locale) })}
                    />
                  </small>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </div>
      <CareerButton
        isMain
        disabled={count === 0}
        onClick={() => onAdd(mergeHeaps(selected))}
        value={
          count > 0 ? (
            <>
              <HudIcon name="data" />+{value}
            </>
          ) : undefined
        }
      >
        {t("career.lab.review", { count: count.toLocaleString(locale) })}
      </CareerButton>
    </CareerDialog>
  );
}

type HeapLabelParams = { heap: CareerHeap; t: Translate };

function getHeapLabel({ heap, t }: HeapLabelParams): string {
  return heap.color && heap.color !== "Neutral"
    ? t("career.lab.unused", { color: t(`game.color.${heap.color}`) })
    : t("career.lab.spare");
}

function getHeapName({ heap, t }: HeapLabelParams): string {
  return heap.color && heap.color !== "Neutral" ? t(`game.color.${heap.color}`) : t("career.lab.spare");
}

function mergeHeaps(heaps: readonly CareerHeap[]): CareerCounts {
  const total: CareerCounts = {};
  for (const [cardId, count] of heaps.flatMap((heap) => Object.entries(heap.cards))) {
    total[cardId] = (total[cardId] ?? 0) + count;
  }
  return total;
}
