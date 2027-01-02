import type { CareerCounts, CareerProfile } from "@aegis/shared/career/CareerContracts";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import { useMemo, useState } from "react";
import { CareerCardFace } from "@/career/CareerCardFace";
import { CareerConfirmDialog } from "@/career/CareerConfirmDialog";
import { CareerStepper } from "@/career/CareerStepper";
import { listCareerSetGoals } from "@/career/lab/listCareerSetGoals";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerDialog } from "@/career/shell/CareerDialog";
import { CareerSelect } from "@/career/shell/CareerSelect";
import { HudIcon } from "@/career/shell/HudIcon";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/lab/completeSet.css";

type Props = {
  profile: CareerProfile;
  initialSet: string;
  busy: boolean;
  onCreate: (cards: CareerCounts) => Promise<boolean>;
  onClose: () => void;
};

const maximumCopies = 4;

export function CareerCompleteSet({ profile, initialSet, busy, onCreate, onClose }: Props) {
  const { t, locale } = useTranslation();
  const { data, starters, victories, arenaWins, collection } = profile;
  const [copies, setCopies] = useState(1);
  const [selected, setSelected] = useState(initialSet);
  const [isConfirming, setIsConfirming] = useState(false);
  const goals = useMemo(
    () =>
      listCareerSetGoals({
        starters,
        victories: listCareerUnlocks({ victories, arenaWins }),
        owned: collection.cards,
        copies,
      }),
    [starters, victories, arenaWins, collection.cards, copies],
  );
  const goal = goals.find(({ set }) => set === selected) ?? goals.find(({ missing }) => missing > 0) ?? goals[0];
  if (!goal) {
    return null;
  }
  const { set, total, missing, cards, cost } = goal;
  const price = cost.toLocaleString(locale);
  const count = missing.toLocaleString(locale);
  const isBlocked = missing === 0 || data < cost;

  async function confirm() {
    setSelected(set);
    await onCreate(cards);
    setIsConfirming(false);
  }

  if (isConfirming) {
    return (
      <CareerConfirmDialog
        title={`${set} · ${t("career.decks.createAllTitle", { count })}`}
        body={t("career.decks.createAllBody", { cost: price, left: (data - cost).toLocaleString(locale) })}
        confirmLabel={t("career.decks.createAll")}
        isConfirmBlocked={isBlocked}
        busy={busy}
        onConfirm={() => void confirm()}
        onClose={() => setIsConfirming(false)}
      />
    );
  }

  return (
    <CareerDialog className="career-complete" title={t("career.lab.completeSet")} onClose={onClose}>
      <div className="career-dialog__scroll">
        <p>{t("career.lab.goalHint")}</p>
        <div className="career-complete__tools">
          <CareerSelect
            label={t("career.cards.set")}
            value={set}
            options={goals.map((entry) => ({
              value: entry.set,
              label: `${entry.set} · ${entry.total - entry.missing}/${entry.total}`,
            }))}
            onChange={setSelected}
          />
          <CareerStepper
            label={t("career.card.copies")}
            value={copies}
            maximum={maximumCopies}
            onChange={(value) => {
              setSelected(set);
              setCopies(value);
            }}
          />
        </div>
        <progress
          max={total}
          value={total - missing}
          aria-label={t("career.cards.owned", { owned: total - missing, total })}
        />
        {missing ? (
          <>
            <div className="career-complete__summary">
              <strong>{t("career.decks.missing", { count })}</strong>
              <span>
                <HudIcon name="data" size={20} />
                {t("career.data", { count: price })}
              </span>
            </div>
            <ul key={set}>
              {Object.entries(cards).map(([cardId, amount]) => (
                <li key={cardId}>
                  <CareerCardFace cardId={cardId} />
                  <span>{cardId}</span>
                  <b>×{amount}</b>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <strong className="career-complete__done">
            <HudIcon name="check" />
            {t("career.lab.goalMet")}
          </strong>
        )}
      </div>
      {missing ? (
        <CareerButton isMain hasPopup disabled={busy || isBlocked} onClick={() => setIsConfirming(true)}>
          {cost > data
            ? t("career.card.createShort", { count: (cost - data).toLocaleString(locale) })
            : t("career.decks.createAll")}
        </CareerButton>
      ) : null}
    </CareerDialog>
  );
}
