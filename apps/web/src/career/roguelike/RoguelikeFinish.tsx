import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import type { RoguelikeRun } from "@aegis/shared/roguelike/RoguelikeRun";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import { RoguelikePanel } from "@/career/roguelike/RoguelikePanel";
import { RoguelikePlate } from "@/career/roguelike/RoguelikePlate";
import { RoguelikeScene } from "@/career/roguelike/RoguelikeScene";
import { RoguelikeTrack } from "@/career/roguelike/RoguelikeTrack";
import { CareerButton } from "@/career/shell/CareerButton";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  run: RoguelikeRun;
  profile: Pick<CareerProfile, "victories" | "arenaWins">;
  busy: boolean;
  onClaim: () => void;
};

export function RoguelikeFinish({ run, profile, busy, onClaim }: Props) {
  const { t } = useTranslation();
  const { wins } = run;
  const { winsToFinish: total } = roguelikeRules;
  return (
    <RoguelikeScene>
      <RoguelikePlate title={t("roguelike.track.wins", { wins, total })}>
        <RoguelikeTrack run={run} />
      </RoguelikePlate>
      <RoguelikePanel
        note={wins === total ? t("roguelike.result.complete") : t("roguelike.result.over")}
        run={run}
        profile={profile}
        wins={wins}
      />
      <CareerButton isMain icon="gift" disabled={busy} onClick={onClaim}>
        {t("roguelike.claim")}
      </CareerButton>
    </RoguelikeScene>
  );
}
