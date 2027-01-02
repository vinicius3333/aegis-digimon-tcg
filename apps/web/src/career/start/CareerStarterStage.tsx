import type { CareerShopStarterEntry } from "@aegis/shared/career/CareerShopStarter";
import { getCareerAceCardId } from "@/career/decks/getCareerAceCardId";
import { CareerCardFace } from "@/career/CareerCardFace";
import "@/career/start/starterStage.css";

type Props = { product: CareerShopStarterEntry };

export function CareerStarterStage({ product }: Props) {
  const { aceCardId, main } = product;
  const partner = getCareerAceCardId({ cardIds: main.map(([id]) => id).filter((id) => id !== aceCardId) });
  return (
    <div className="career-starter-stage" aria-hidden="true">
      <div className="career-starter-stage__light" />
      <div className="career-starter-stage__floor" />
      <div className="career-starter-stage__halo">
        <i />
      </div>
      <div className="career-starter-stage__cards">
        <CareerCardFace cardId={aceCardId} decorative />
        {partner ? <CareerCardFace cardId={partner} decorative /> : null}
      </div>
    </div>
  );
}
