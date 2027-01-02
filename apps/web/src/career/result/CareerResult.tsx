import type { CareerBattleReward, CareerProfile } from "@aegis/shared/career/CareerContracts";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { useEffect, useState } from "react";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerMatchResult } from "@/career/result/CareerMatchResult";
import type { CareerPackChoice } from "@/career/result/CareerPackChoice";
import { CareerResultNews } from "@/career/result/CareerResultNews";
import { CareerRivalResult } from "@/career/result/CareerRivalResult";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerNotice } from "@/career/shell/CareerNotice";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/result/result.css";

const RETRY_DELAY_MS = 1200;
const RETRY_LIMIT = 8;

type Props = {
  matchId: string;
  profile: CareerProfile;
  busy: boolean;
  onReload: () => Promise<unknown>;
  onNavigate: (route: CareerRoute) => void;
  onChoosePacks: (choice: CareerPackChoice) => Promise<boolean>;
  onOpenPacks: (packs: readonly CareerPackOrder[]) => void;
};

export function CareerResult({ matchId, profile, busy, onReload, onNavigate, onChoosePacks, onOpenPacks }: Props) {
  const { t } = useTranslation();
  const [attempts, setAttempts] = useState(0);
  const reward = profile.lastReward?.matchId === matchId ? profile.lastReward : undefined;
  const match = profile.lastMatch?.matchId === matchId ? profile.lastMatch : undefined;
  const isWaiting = !reward && !match && attempts < RETRY_LIMIT;

  useEffect(() => {
    if (!isWaiting) {
      return;
    }
    const timer = setTimeout(() => {
      void onReload().then(() => setAttempts((count) => count + 1));
    }, RETRY_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isWaiting, attempts, onReload]);

  if (reward) {
    return (
      <RewardDetails
        reward={reward}
        profile={profile}
        busy={busy}
        onNavigate={onNavigate}
        onChoosePacks={onChoosePacks}
        onOpenPacks={onOpenPacks}
      />
    );
  }
  if (match) {
    return <CareerMatchResult match={match} onNavigate={onNavigate} />;
  }
  return (
    <CareerNotice still="stage-middle">
      <p>{isWaiting ? t("career.result.saving") : t("career.result.missing")}</p>
      {isWaiting ? null : (
        <CareerButton isMain onClick={() => setAttempts(0)}>
          {t("career.retry")}
        </CareerButton>
      )}
    </CareerNotice>
  );
}

type DetailsProps = Omit<Props, "matchId" | "onReload"> & { reward: CareerBattleReward };

function RewardDetails({ reward, profile, busy, onNavigate, onChoosePacks, onOpenPacks }: DetailsProps) {
  const [isShowingNews, setIsShowingNews] = useState(false);
  const found = findCareerFoe(reward.foeId);
  if (!found) {
    return null;
  }
  const { foe, region } = found;
  if (isShowingNews) {
    return (
      <CareerResultNews
        reward={reward}
        foe={foe}
        region={region}
        profile={profile}
        busy={busy}
        onNavigate={onNavigate}
        onChoosePacks={onChoosePacks}
        onOpenPacks={onOpenPacks}
      />
    );
  }
  return (
    <CareerRivalResult
      reward={reward}
      foe={foe}
      region={region}
      profile={profile}
      hasNews={reward.firstWin || profile.choice?.foeId === foe.id}
      onShowNews={() => setIsShowingNews(true)}
      onNavigate={onNavigate}
    />
  );
}
