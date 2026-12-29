import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerAreas } from "@aegis/shared/career/careerAreas";
import { CareerService } from "@aegis/shared/career/CareerService";
import { isCareerServiceOpen } from "@aegis/shared/career/isCareerServiceOpen";
import { useRef, useState } from "react";
import { careerLastRivalPreference } from "@/career/careerLastRivalPreference";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { getCareerStageNumber } from "@/career/getCareerStageNumber";
import { CareerRivalRail } from "@/career/journey/CareerRivalRail";
import { CareerRivalStage } from "@/career/rivalStage/CareerRivalStage";
import { useStandeeRoom } from "@/career/rivalStage/useStandeeRoom";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerLockedScene } from "@/career/shell/CareerLockedScene";
import { CareerNameplate } from "@/career/shell/CareerNameplate";
import { CareerPanelScene } from "@/career/shell/CareerPanelScene";
import { HudAmount } from "@/career/shell/HudAmount";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/arena/arena.css";

type Props = { profile: CareerProfile; onNavigate: (route: CareerRoute) => void };

export function CareerArena({ profile, onNavigate }: Props) {
  const { t } = useTranslation();
  const { victories, goals } = profile;
  const [selectedId, setSelectedId] = useState(() => careerLastRivalPreference.read());
  const stage = useRef<HTMLDivElement>(null);
  const hasStandeeRoom = useStandeeRoom({ stage });
  const image = getCityStillPath({ name: "arena" });
  const beaten = careerAreas
    .flatMap((region) => region.foes.map((foe) => ({ region, foe })))
    .filter(({ foe }) => victories.includes(foe.id));
  const selected =
    beaten.find(({ foe }) => foe.id === selectedId) ??
    beaten.find(({ foe }) => foe.id === victories.at(-1)) ??
    beaten[0];
  if (!selected || !isCareerServiceOpen({ service: CareerService.ARENA.value, victories })) {
    return <CareerLockedScene image={image} service={CareerService.ARENA} onNavigate={onNavigate} />;
  }
  const { foe } = selected;
  const stars = `${beaten.filter((entry) => goals.includes(entry.foe.id)).length}/${beaten.length}`;
  return (
    <CareerPanelScene
      image={image}
      label={t("career.service.arena")}
      stage={<CareerRivalStage ref={stage} regionId="arena" name={foe.name} hasRoom={hasStandeeRoom} />}
    >
      <div className="career-arena">
        <header>
          <CareerNameplate foe={foe} code={getCareerStageNumber(selected)} />
          <HudAmount icon="goal" size={28} value={stars} label={`${t("career.fight.bonus")}: ${stars}`} />
        </header>
        <CareerRivalRail
          foes={beaten.map((entry) => entry.foe)}
          victories={victories}
          goals={goals}
          currentFoeId={undefined}
          selectedId={foe.id}
          onSelect={setSelectedId}
        />
        <CareerButton isMain onClick={() => onNavigate({ section: CareerSection.FIGHT.value, id: foe.id })}>
          {t("career.fight.rematch")}
        </CareerButton>
      </div>
    </CareerPanelScene>
  );
}
