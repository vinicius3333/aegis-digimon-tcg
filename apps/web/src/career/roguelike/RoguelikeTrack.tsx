import type { RoguelikeRun } from "@aegis/shared/roguelike/RoguelikeRun";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import { RoguelikeLives } from "@/career/roguelike/RoguelikeLives";
import { HudIcon } from "@/career/shell/HudIcon";
import { useTranslation } from "@/i18n/useTranslation";

const ICON_SIZE = 38;

type Change = "gained" | "lost";

type Props = { run: Pick<RoguelikeRun, "wins" | "hearts">; change?: Change };

export function RoguelikeTrack({ run: { wins, hearts }, change }: Props) {
  const { t } = useTranslation();
  const { winsToFinish: total } = roguelikeRules;
  return (
    <div className="arena-track">
      <span className="arena-track__wins" role="img" aria-label={t("roguelike.track.wins", { wins, total })}>
        {Array.from({ length: total }, (_, index) => (
          <span key={index} data-changed={(change === "gained" && index === wins - 1) || undefined}>
            <HudIcon name={index < wins ? "goal" : "goal-empty"} size={ICON_SIZE} />
          </span>
        ))}
      </span>
      <RoguelikeLives lives={hearts} lostLife={change === "lost"} />
    </div>
  );
}
