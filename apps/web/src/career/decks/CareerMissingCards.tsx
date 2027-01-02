import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { getCareerCraftCost } from "@aegis/shared/career/getCareerCraftCost";
import { useId, useState } from "react";
import { CareerCardFace } from "@/career/CareerCardFace";
import { CareerConfirmDialog } from "@/career/CareerConfirmDialog";
import type { CareerMissingCounts } from "@/career/decks/CareerMissingCounts";
import { CareerButton } from "@/career/shell/CareerButton";
import { HudIcon } from "@/career/shell/HudIcon";
import { playSound } from "@/design/sound";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";
import { total } from "@/screens/deckCounts";
import "@/career/decks/missingCards.css";

type Props = {
  missing: CareerMissingCounts;
  data: number;
  busy: boolean;
  onCreateAll: () => Promise<boolean>;
  onRemove: () => void;
  onMenu: (cardId: string) => void;
};

export function CareerMissingCards({ missing, data, busy, onCreateAll, onRemove, onMenu }: Props) {
  const { t, locale } = useTranslation();
  const listId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const craftableCount = total(missing.craftable);
  const unavailableCount = total(missing.unavailable);
  const cost = Object.entries(missing.craftable).reduce(
    (sum, [cardId, count]) => sum + count * (getCareerCraftCost({ cardId }) ?? 0),
    0,
  );
  const price = cost.toLocaleString(locale);
  const remaining = t("career.decks.stayMissing", { count: unavailableCount });
  const summary = t("career.decks.createAllBody", { cost: price, left: (data - cost).toLocaleString(locale) });

  async function createAll() {
    await onCreateAll();
    setIsConfirming(false);
  }

  return (
    <div className="career-missing">
      <div className="career-missing__bar">
        <button
          type="button"
          className="career-missing__toggle"
          aria-expanded={isOpen}
          aria-controls={isOpen ? listId : undefined}
          onClick={() => {
            playSound("nav");
            setIsOpen(!isOpen);
          }}
        >
          <span>
            {t("career.decks.missing", { count: craftableCount + unavailableCount })}
            {craftableCount > 0 && unavailableCount > 0 ? <small>{remaining}</small> : null}
            {cost > data ? (
              <small>{t("career.card.createShort", { count: (cost - data).toLocaleString(locale) })}</small>
            ) : null}
          </span>
          <HudIcon name="next" size={18} />
        </button>
        <div className="career-missing__actions">
          {craftableCount > 0 ? (
            <CareerButton
              disabled={busy || cost > data}
              hasPopup
              label={`${t("career.decks.createAll")} · ${t("career.data", { count: price })}`}
              value={
                <>
                  <HudIcon name="data" size={16} />
                  {price}
                </>
              }
              onClick={() => setIsConfirming(true)}
            >
              {t("career.decks.createAll")}
            </CareerButton>
          ) : null}
          <CareerButton disabled={busy} onClick={onRemove}>
            {t("career.decks.removeMissing")}
          </CareerButton>
        </div>
      </div>
      {isOpen ? (
        <div id={listId} className="career-missing__groups">
          <MissingGroup title={t("career.decks.createNow")} cards={missing.craftable} hasCost onMenu={onMenu} />
          <MissingGroup title={t("career.decks.notAvailable")} cards={missing.unavailable} onMenu={onMenu} />
        </div>
      ) : null}
      {isConfirming && craftableCount > 0 ? (
        <CareerConfirmDialog
          title={t("career.decks.createAllTitle", { count: craftableCount })}
          body={unavailableCount > 0 ? `${summary} ${remaining}.` : summary}
          confirmLabel={t("career.decks.createAll")}
          isConfirmBlocked={craftableCount === 0 || cost > data}
          busy={busy}
          onConfirm={() => void createAll()}
          onClose={() => setIsConfirming(false)}
        />
      ) : null}
    </div>
  );
}

type GroupProps = { title: string; cards: CareerCounts; hasCost?: boolean; onMenu: (cardId: string) => void };

function MissingGroup({ title, cards, hasCost, onMenu }: GroupProps) {
  const { t, locale } = useTranslation();
  const getCardName = useTranslatedCardName();
  const entries = Object.entries(cards);
  if (entries.length === 0) {
    return null;
  }
  return (
    <section aria-label={title}>
      <h3>
        {title} <b>{total(cards)}</b>
      </h3>
      <ul>
        {entries.map(([cardId, count]) => {
          const cost = hasCost ? ((getCareerCraftCost({ cardId }) ?? 0) * count).toLocaleString(locale) : undefined;
          const label = [getCardName(cardId), `×${count}`, cost && t("career.data", { count: cost })];
          return (
            <li key={cardId}>
              <button type="button" aria-label={label.filter(Boolean).join(" · ")} onClick={() => onMenu(cardId)}>
                <CareerCardFace cardId={cardId} decorative />
                <span>
                  <b>×{count}</b>
                  {cost ? (
                    <span>
                      <HudIcon name="data" size={16} />
                      {cost}
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
