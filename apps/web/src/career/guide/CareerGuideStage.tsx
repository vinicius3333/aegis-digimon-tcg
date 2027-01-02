import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { getCareerOpenProducts } from "@aegis/shared/career/getCareerOpenProducts";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import { CareerGuideArena } from "@/career/guide/CareerGuideArena";
import { CareerGuideBoosters } from "@/career/guide/CareerGuideBoosters";
import { CareerGuideFriends } from "@/career/guide/CareerGuideFriends";
import { CareerGuideLab } from "@/career/guide/CareerGuideLab";
import { CareerGuideMissions } from "@/career/guide/CareerGuideMissions";
import { CareerGuideRival } from "@/career/guide/CareerGuideRival";
import { CareerGuideRoad } from "@/career/guide/CareerGuideRoad";
import { CareerGuideTopic } from "@/career/guide/CareerGuideTopic";
import { CareerCharm } from "@/career/portrait/CareerCharm";
import { HudAmount } from "@/career/shell/HudAmount";
import { useTranslation } from "@/i18n/useTranslation";

const SHOP_PACKS = 5;

type Props = { topic: CareerGuideTopic; profile: CareerProfile };

export function CareerGuideStage({ topic, profile }: Props) {
  const { t, locale } = useTranslation();
  const { victories } = profile;
  const products = getCareerOpenProducts({ victories: listCareerUnlocks(profile) });
  switch (topic) {
    case CareerGuideTopic.CAREER.value:
      return <CareerGuideRoad starter={profile.starters[0]} victories={victories} />;
    case CareerGuideTopic.JOURNEY.value:
      return (
        <div className="career-guide__prize">
          <CareerCharm name="Greymon" />
          <CareerGuideBoosters
            productIds={Array.from({ length: careerEconomy.bossChoicePacks }, () => careerEconomy.startingPacks[0])}
          />
        </div>
      );
    case CareerGuideTopic.RIVALS.value:
      return <CareerGuideRival victories={victories} />;
    case CareerGuideTopic.ARENA.value:
      return <CareerGuideArena starter={profile.starters[0]} />;
    case CareerGuideTopic.BOOSTERS.value:
      return (
        <>
          <CareerGuideBoosters productIds={products.slice(-SHOP_PACKS)} />
          <p className="career-window career-guide__price">
            <HudAmount
              icon="bits"
              size={34}
              value={careerEconomy.boosterPrice.toLocaleString(locale)}
              label={t("career.bits", { count: careerEconomy.boosterPrice })}
            />
          </p>
        </>
      );
    case CareerGuideTopic.LAB.value:
      return <CareerGuideLab starter={profile.starters[0]} />;
    case CareerGuideTopic.MISSIONS.value:
      return <CareerGuideMissions missions={profile.missions} />;
    case CareerGuideTopic.FRIENDS.value:
      return <CareerGuideFriends starter={profile.starters[0]} />;
  }
}
