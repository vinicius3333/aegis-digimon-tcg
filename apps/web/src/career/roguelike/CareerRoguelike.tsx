import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import type { RoguelikeClaimResult } from "@aegis/shared/roguelike/RoguelikeClaimResult";
import { RoguelikeRunStatus } from "@aegis/shared/roguelike/RoguelikeRunStatus";
import { useState } from "react";
import { careerApi } from "@/career/careerApi";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { RoguelikeEntry } from "@/career/roguelike/RoguelikeEntry";
import { RoguelikeFinish } from "@/career/roguelike/RoguelikeFinish";
import { RoguelikeMatchResult } from "@/career/roguelike/RoguelikeMatchResult";
import { RoguelikePerkOffer } from "@/career/roguelike/RoguelikePerkOffer";
import { RoguelikePrize } from "@/career/roguelike/RoguelikePrize";
import { RoguelikeReady } from "@/career/roguelike/RoguelikeReady";
import { useArenaMatchWait } from "@/career/roguelike/useArenaMatchWait";
import { CareerNotice } from "@/career/shell/CareerNotice";
import type { RunCareerAction } from "@/career/useCareer";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/result/result.css";
import "@/career/roguelike/roguelike.css";

type Props = {
  matchId?: string;
  profile: CareerProfile;
  busy: boolean;
  run: RunCareerAction;
  onReload: () => Promise<unknown>;
  onNavigate: (route: CareerRoute) => void;
  onPlay: (deckId: string) => void;
};

type Claimed = { prize: RoguelikeClaimResult["prize"]; wins: number };

export function CareerRoguelike({ matchId, profile, busy, run: runAction, onReload, onNavigate, onPlay }: Props) {
  const { t } = useTranslation();
  const [claimed, setClaimed] = useState<Claimed>();
  const { roguelike: run } = profile;
  const match = matchId !== undefined && run?.lastMatch?.matchId === matchId ? run.lastMatch : undefined;
  const isWaiting = useArenaMatchWait({ isMissing: matchId !== undefined && !match, onReload });

  async function claim(wins: number) {
    await runAction(async () => {
      const { state, prize } = await careerApi.claimArena();
      if (prize.bits > 0) {
        setClaimed({ prize, wins });
      }
      return state;
    });
  }

  async function retire(fullGames: number) {
    const next = await runAction(careerApi.retireArena);
    if (next && fullGames === 0) {
      await claim(0);
    }
  }

  async function start() {
    if (await runAction(careerApi.startArena)) {
      setClaimed(undefined);
    }
  }

  if (isWaiting) {
    return (
      <CareerNotice still="stage-middle">
        <p>{t("career.result.saving")}</p>
      </CareerNotice>
    );
  }
  if (run && match) {
    return (
      <RoguelikeMatchResult
        key={match.matchId}
        run={run}
        match={match}
        profile={profile}
        onContinue={() => onNavigate({ section: CareerSection.ROGUELIKE.value })}
      />
    );
  }
  if (claimed && !run) {
    return <RoguelikePrize {...claimed} busy={busy} onStart={() => void start()} onNavigate={onNavigate} />;
  }
  if (!run) {
    return <RoguelikeEntry profile={profile} busy={busy} onStart={() => void start()} />;
  }
  if (run.status === RoguelikeRunStatus.FINISHED.value) {
    return <RoguelikeFinish run={run} profile={profile} busy={busy} onClaim={() => void claim(run.wins)} />;
  }
  if (run.offer.length > 0) {
    return (
      <RoguelikePerkOffer
        key={run.lastMatch?.matchId}
        run={run}
        busy={busy}
        onChoose={(perk) => void runAction(() => careerApi.chooseArenaPerk(perk))}
      />
    );
  }
  return (
    <RoguelikeReady
      run={run}
      profile={profile}
      busy={busy}
      onNavigate={onNavigate}
      onPlay={onPlay}
      onRetire={() => void retire(run.fullGames)}
    />
  );
}
