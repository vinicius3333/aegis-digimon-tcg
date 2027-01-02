import { CareerCardFace } from "@/career/CareerCardFace";
import { findCareerGuideStarters } from "@/career/guide/findCareerGuideStarters";
import { CareerCharm } from "@/career/portrait/CareerCharm";
import { HudIcon } from "@/career/shell/HudIcon";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { starter: string | undefined };

export function CareerGuideFriends({ starter }: Props) {
  const { t } = useTranslation();
  const [own, other] = findCareerGuideStarters(starter);
  return (
    <div className="career-guide__swap">
      <div>
        <CareerCharm name={own.digimon} />
        <CareerCardFace cardId={own.aceCardId} decorative />
        <p className="career-window career-guide__price">{t("careerFriends.trade.give")}</p>
      </div>
      <span className="career-window career-guide__arrows">
        <HudIcon name="next" size={30} />
        <HudIcon name="previous" size={30} />
      </span>
      <div data-new>
        <CareerCharm name={other.digimon} />
        <CareerCardFace cardId={other.aceCardId} decorative />
        <p className="career-window career-guide__price">{t("careerFriends.trade.receive")}</p>
      </div>
    </div>
  );
}
