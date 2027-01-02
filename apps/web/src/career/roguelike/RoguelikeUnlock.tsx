import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import { CareerNewsTiles } from "@/career/result/CareerNewsTiles";
import { listCareerOpenings } from "@/career/result/listCareerOpenings";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { profile: Pick<CareerProfile, "victories" | "arenaWins"> };

export function RoguelikeUnlock({ profile: { victories, arenaWins } }: Props) {
  const { t, locale } = useTranslation();
  const { winsPerRegion } = roguelikeRules;
  const wins = winsPerRegion - (arenaWins % winsPerRegion);
  const news = listCareerOpenings({
    before: listCareerUnlocks({ victories, arenaWins }),
    after: listCareerUnlocks({ victories, arenaWins: arenaWins + wins }),
    locale,
    t,
  });
  return news.length > 0 ? (
    <div className="arena-unlock">
      <p>{t("roguelike.unlock.next", { wins })}</p>
      <CareerNewsTiles news={news} />
    </div>
  ) : null;
}
