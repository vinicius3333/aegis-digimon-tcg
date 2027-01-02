import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import { RoguelikeLoop } from "@/career/roguelike/RoguelikeLoop";
import { RoguelikePanel } from "@/career/roguelike/RoguelikePanel";
import { RoguelikePlate } from "@/career/roguelike/RoguelikePlate";
import { RoguelikeScene } from "@/career/roguelike/RoguelikeScene";
import { RoguelikeTrack } from "@/career/roguelike/RoguelikeTrack";
import { CareerButton } from "@/career/shell/CareerButton";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  profile: Pick<CareerProfile, "starters" | "victories" | "arenaWins">;
  busy: boolean;
  onStart: () => void;
};

export function RoguelikeEntry({ profile, busy, onStart }: Props) {
  const { t } = useTranslation();
  const { winsToFinish: wins, hearts } = roguelikeRules;
  return (
    <RoguelikeScene>
      <RoguelikePlate title={t("roguelike.step.run", { wins, losses: hearts })}>
        <RoguelikeTrack run={{ wins: 0, hearts }} />
      </RoguelikePlate>
      <RoguelikePanel note={t("roguelike.prize.goal")} run={{ wins, fullGames: wins }} profile={profile}>
        <RoguelikeLoop starter={profile.starters[0]} />
      </RoguelikePanel>
      <CareerButton isMain disabled={busy} onClick={onStart}>
        {t("roguelike.start")}
      </CareerButton>
    </RoguelikeScene>
  );
}
