import type { CareerChallengeProgress } from "@aegis/shared/career/CareerChallengeProgress";
import { useRef } from "react";
import { careerApi } from "@/career/careerApi";
import { CareerProgressBar } from "@/career/CareerProgressBar";
import { CareerChallengePrize } from "@/career/challenges/CareerChallengePrize";
import { careerChallengeLabels } from "@/career/challenges/careerChallengeLabels";
import type { CareerChallengeTier } from "@/career/challenges/getCareerChallengeTier";
import { getCareerChallengeTier } from "@/career/challenges/getCareerChallengeTier";
import { hasCareerChallengeReward } from "@/career/challenges/hasCareerChallengeReward";
import { PadPulse } from "@/career/gamepad/PadPulse";
import { vibrateCareerPad } from "@/career/gamepad/vibrateCareerPad";
import { getCareerPacksText } from "@/career/result/getCareerPacksText";
import { CareerButton } from "@/career/shell/CareerButton";
import { HudIcon } from "@/career/shell/HudIcon";
import type { ShowCareerNotice } from "@/career/shell/ShowCareerNotice";
import type { RunCareerAction } from "@/career/useCareer";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  progress: CareerChallengeProgress;
  busy: boolean;
  run: RunCareerAction;
  onNotice: ShowCareerNotice;
};

export function CareerChallengeRow({ progress, busy, run, onNotice }: Props) {
  const { t, locale } = useTranslation();
  const row = useRef<HTMLLIElement>(null);
  const { challenge, amount, claimed } = progress;
  const { icon, nameKey, hintKey } = careerChallengeLabels[challenge];
  const name = t(nameKey);
  const tier = getCareerChallengeTier(progress);

  async function claim({ bits, packs }: CareerChallengeTier) {
    if (await run(() => careerApi.claimChallenge(challenge, claimed))) {
      vibrateCareerPad(PadPulse.REWARD.value);
      const prize = [t("career.loot.bits", { count: bits.toLocaleString(locale) })];
      if (packs > 0) {
        prize.push(getCareerPacksText({ count: packs, t }));
      }
      onNotice(t("careerPlayers.challenges.claimed", { prize: prize.join(" + ") }));
      row.current?.focus({ preventScroll: true });
    }
  }

  if (!tier) {
    return (
      <li ref={row} tabIndex={-1} data-done>
        <HudIcon name={icon} size={28} />
        <div>
          <span>{name}</span>
          <small>{t(hintKey)}</small>
        </div>
        <span className="career-missions__prize">
          <HudIcon name="check" size={20} />
          {t("career.mission.done")}
        </span>
      </li>
    );
  }
  const reached = Math.min(amount, tier.target);
  const progressText = t("career.mission.progress", {
    progress: reached.toLocaleString(locale),
    target: tier.target.toLocaleString(locale),
  });
  return (
    <li ref={row} tabIndex={-1}>
      <HudIcon name={icon} size={28} />
      <div>
        <span>{name}</span>
        <small>{t(hintKey)}</small>
        <span>
          <CareerProgressBar value={reached} maximum={tier.target} label={`${name}: ${progressText}`} />
          <small aria-hidden="true">{progressText}</small>
        </span>
      </div>
      <CareerChallengePrize bits={tier.bits} packs={tier.packs} />
      {hasCareerChallengeReward(progress) ? (
        <CareerButton
          isMain
          disabled={busy}
          label={`${t("career.challenge.claim")}: ${name}`}
          onClick={() => void claim(tier)}
        >
          {t("career.challenge.claim")}
        </CareerButton>
      ) : null}
    </li>
  );
}
