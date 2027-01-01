import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { useState } from "react";
import { CareerBoosterDialog } from "@/career/result/CareerBoosterDialog";
import type { CareerPackChoice } from "@/career/result/CareerPackChoice";
import { CareerButton } from "@/career/shell/CareerButton";
import { HudIcon } from "@/career/shell/HudIcon";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  foeId: string | undefined;
  profile: CareerProfile;
  busy: boolean;
  isReward?: boolean;
  onChoosePacks: (choice: CareerPackChoice) => Promise<boolean>;
  onOpenPacks: (packs: readonly CareerPackOrder[]) => void;
};

export function CareerPendingChoice({ foeId, profile, busy, isReward = false, onChoosePacks, onOpenPacks }: Props) {
  const { t } = useTranslation();
  const [openFoeId, setOpenFoeId] = useState<string>();
  const count = careerEconomy.bossChoicePacks;
  const action = t("career.choice.open", { count });
  const message = t("career.choice.pending", { name: findCareerFoe(foeId ?? "")?.foe.name ?? "", count });

  function renderInvitation() {
    if (!foeId) {
      return null;
    }
    if (isReward) {
      return (
        <>
          <p className="career-result__line career-result__gift">
            <HudIcon name="gift" size={34} />
            {message}
          </p>
          <CareerButton isMain hasPopup onClick={() => setOpenFoeId(foeId)}>
            {action}
          </CareerButton>
        </>
      );
    }
    return (
      <button
        type="button"
        className="career-window career-gift"
        aria-haspopup="dialog"
        aria-label={`${action}. ${message}`}
        onClick={() => {
          playSound("nav");
          setOpenFoeId(foeId);
        }}
      >
        <HudIcon name="gift" />
        <span className="career-gift__title">{action}</span>
      </button>
    );
  }

  return (
    <>
      {renderInvitation()}
      {openFoeId ? (
        <CareerBoosterDialog
          foeId={openFoeId}
          profile={profile}
          busy={busy}
          onChoosePacks={onChoosePacks}
          onOpenPacks={onOpenPacks}
          onClose={() => setOpenFoeId(undefined)}
        />
      ) : null}
    </>
  );
}
