import { getRoguelikePrize } from "@aegis/shared/roguelike/getRoguelikePrize";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import { CareerLoot } from "@/career/result/CareerLoot";
import { CareerDialog } from "@/career/shell/CareerDialog";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { victories: readonly string[]; wins?: number; onClose: () => void };

export function RoguelikePrizeTable({ victories, wins, onClose }: Props) {
  const { t } = useTranslation();
  const { winsToFinish, hearts: fullGames } = roguelikeRules;
  return (
    <CareerDialog title={t("roguelike.ladder.title")} onClose={onClose}>
      <ol className="arena-prizes">
        {Array.from({ length: winsToFinish + 1 }, (_, count) => (
          <li key={count} aria-current={count === wins || undefined}>
            <span className="aegis-sr-only">{t("roguelike.ladder.wins", { wins: count })}</span>
            <strong aria-hidden="true">{count}</strong>
            <CareerLoot productIds={[]} {...getRoguelikePrize({ run: { wins: count, fullGames }, victories })} />
          </li>
        ))}
      </ol>
      <p className="arena-prizes__note">{t("roguelike.ladder.none", { matches: fullGames })}</p>
    </CareerDialog>
  );
}
