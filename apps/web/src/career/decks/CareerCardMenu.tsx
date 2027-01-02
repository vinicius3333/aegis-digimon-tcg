import type { CareerDeck, CareerProfile } from "@aegis/shared/career/CareerContracts";
import { CareerService } from "@aegis/shared/career/CareerService";
import { getCareerDismantleValue } from "@aegis/shared/career/getCareerDismantleValue";
import { isCareerServiceOpen } from "@aegis/shared/career/isCareerServiceOpen";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { getLabLockText } from "@/career/home/getLabLockText";
import { CareerCardFace } from "@/career/CareerCardFace";
import { CareerConfirmDialog } from "@/career/CareerConfirmDialog";
import { CareerCreateButton } from "@/career/lab/CareerCreateButton";
import { getCareerCreationCost } from "@/career/lab/getCareerCreationCost";
import { listCareerHeaps } from "@/career/lab/listCareerHeaps";
import { useCareerCrafting } from "@/career/lab/useCareerCrafting";
import { prepareFlight } from "@/career/result/prepareFlight";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerDialog } from "@/career/shell/CareerDialog";
import { HudAmount } from "@/career/shell/HudAmount";
import { HudIcon } from "@/career/shell/HudIcon";
import type { RunCareerAction } from "@/career/useCareer";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/decks/cardMenu.css";

type Props = {
  cardId: string;
  owned: number;
  copyLimit: number;
  requiresDeckSlot?: boolean;
  profile?: CareerProfile;
  decks: readonly CareerDeck[];
  busy: boolean;
  run: RunCareerAction;
  onNotice: (message: string) => void;
  onOpen: () => void;
  onClose: () => void;
};

export function CareerCardMenu({
  cardId,
  owned,
  copyLimit,
  requiresDeckSlot,
  profile,
  decks,
  busy,
  run,
  onNotice,
  onOpen,
  onClose,
}: Props) {
  const { t, locale } = useTranslation();
  const name = useTranslatedCardName()(cardId);
  const { create, dismantle } = useCareerCrafting({ run, onNotice, requiresDeckSlot });
  const [isConfirming, setIsConfirming] = useState(false);
  const fly = useRef<() => void>(undefined);
  const isLabOpen =
    profile !== undefined &&
    isCareerServiceOpen({ service: CareerService.LAB.value, victories: listCareerUnlocks(profile) });
  const cost = owned < copyLimit && profile ? getCareerCreationCost({ cardId, profile }) : undefined;
  const hasSpare =
    listCareerHeaps({ owned: { [cardId]: owned }, decks, alternateArts: profile?.collection.alternateArts }).length > 0;
  const value = (getCareerDismantleValue({ cardId }) ?? 0).toLocaleString(locale);
  const isMissing = owned === 0;

  async function createCopies(amount: number) {
    const flyToTile = prepareFlight({
      from: ".career-card-menu .career-card-face",
      to: `[data-pool-card="${cardId}"] img`,
      amount,
    });
    if (await create({ cardId, amount, owned })) {
      flyToTile();
      onClose();
    }
  }

  async function dismantleCopy() {
    if (!profile) {
      return;
    }
    const isDone = await dismantle({ cards: { [cardId]: 1 }, collection: profile.collection });
    flushSync(() => setIsConfirming(false));
    if (isDone) {
      fly.current?.();
    }
  }

  if (isConfirming) {
    return (
      <CareerConfirmDialog
        title={t("career.lab.confirmTitle")}
        body={t("career.lab.confirmBody", { value })}
        confirmLabel={t("career.lab.confirm")}
        busy={busy}
        onConfirm={() => void dismantleCopy()}
        onClose={() => setIsConfirming(false)}
      />
    );
  }

  const details = <CareerButton onClick={onOpen}>{t("deck.cardDetails")}</CareerButton>;
  return (
    <CareerDialog
      className="career-card-menu"
      title={name}
      badge={
        profile ? (
          <HudAmount
            icon="data"
            value={profile.data.toLocaleString(locale)}
            label={t("career.data", { count: profile.data.toLocaleString(locale) })}
          />
        ) : undefined
      }
      onClose={onClose}
    >
      <div>
        <CareerCardFace cardId={cardId} decorative />
        <div>
          <p>
            {cardId} <b>×{owned}</b>
          </p>
          {isMissing ? null : details}
          {profile && isLabOpen && cost !== undefined ? (
            <CareerCreateButton
              cardId={cardId}
              owned={owned}
              copyLimit={copyLimit}
              cost={cost}
              data={profile.data}
              isMain={isMissing}
              busy={busy}
              onCreate={(amount) => void createCopies(amount)}
            />
          ) : null}
          {isLabOpen && hasSpare ? (
            <CareerButton
              disabled={busy}
              label={t("career.lab.takeApartOne", { value })}
              value={
                <>
                  <HudIcon name="data" />+{value}
                </>
              }
              onClick={() => {
                fly.current = prepareFlight({
                  from: '.career-card-menu .career-button [src$="data.webp"]',
                  to: '.career-card-menu .career-dialog__header [src$="data.webp"]',
                });
                setIsConfirming(true);
              }}
            >
              {t("career.lab.takeApart")}
            </CareerButton>
          ) : null}
          {profile && !isLabOpen ? <p>{profile ? getLabLockText({ profile, t }) : null}</p> : null}
          {isMissing ? details : null}
        </div>
      </div>
    </CareerDialog>
  );
}
