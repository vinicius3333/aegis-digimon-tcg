import { careerAreas } from "@aegis/shared/career/careerAreas";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { getCareerPrize } from "@aegis/shared/career/getCareerPrize";
import { getCareerPrizeProducts } from "@aegis/shared/career/getCareerPrizeProducts";
import { CareerBonusStar } from "@/career/CareerBonusStar";
import { findNextCareerFoe } from "@/career/findNextCareerFoe";
import { getCareerGoalText } from "@/career/getCareerGoalText";
import { CareerCharm } from "@/career/portrait/CareerCharm";
import { CareerLoot } from "@/career/result/CareerLoot";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/fight/fight.css";

const lastFoe = careerAreas.at(-1)!.foes.at(-1)!;

type Props = { victories: readonly string[] };

export function CareerGuideRival({ victories }: Props) {
  const { t } = useTranslation();
  const next = findNextCareerFoe({ victories });
  const foe = next?.foe ?? lastFoe;
  const productIds = getCareerPrizeProducts({ victories });
  return (
    <div className="career-guide__rival">
      <CareerCharm name={foe.name} />
      <div className="career-window career-fight__rival">
        <dl>
          {next ? (
            <>
              <div>
                <dt>{t("career.fight.firstWin")}</dt>
                <dd>
                  <CareerLoot productIds={productIds} {...getCareerPrize({ foe, victories })} />
                </dd>
              </div>
              <div data-bonus data-open>
                <dt>
                  <CareerBonusStar isDone={false} size={32} />
                  <span>{t("career.fight.bonus")}</span>
                </dt>
                <dd>
                  <span className="career-fight__goal">{getCareerGoalText({ goal: foe.goal, t })}</span>
                  <CareerLoot productIds={productIds} bits={0} packs={careerEconomy.goalPacks} />
                </dd>
              </div>
            </>
          ) : null}
          <div>
            <dt>{t("career.fight.rematch")}</dt>
            <dd>
              <CareerLoot productIds={productIds} {...getCareerPrize({ foe, victories: [...victories, foe.id] })} />
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
