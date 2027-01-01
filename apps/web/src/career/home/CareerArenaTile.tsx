import type { RoguelikeRun } from "@aegis/shared/roguelike/RoguelikeRun";
import { RoguelikeRunStatus } from "@aegis/shared/roguelike/RoguelikeRunStatus";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { CareerModeTile } from "@/career/home/CareerModeTile";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  run: Pick<RoguelikeRun, "status" | "wins" | "hearts"> | null;
  isHero: boolean;
  onClick: () => void;
};

export function CareerArenaTile({ run, isHero, onClick }: Props) {
  const { t } = useTranslation();
  const isPlaying = run?.status === RoguelikeRunStatus.PLAYING.value;
  const hasPrize = run?.status === RoguelikeRunStatus.FINISHED.value;
  const progress = isPlaying
    ? t("career.home.arenaRun", { wins: run.wins, total: roguelikeRules.winsToFinish, hearts: run.hearts })
    : undefined;
  const prize = hasPrize ? t("career.home.arenaPrize") : undefined;
  const invitation = isPlaying ? t("career.result.continue") : t("career.home.arenaPlay");
  return (
    <CareerModeTile
      still={isHero ? getCityStillPath({ name: "arena" }) : "/career-trail/tiles/city/arena.webp"}
      title={t("career.tab.roguelike")}
      note={isHero ? progress : (prize ?? progress)}
      action={isHero ? (prize ?? invitation) : undefined}
      count={hasPrize ? 1 : undefined}
      onClick={onClick}
    />
  );
}
