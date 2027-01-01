import { careerRegions } from "@aegis/shared/career/careerRegions";
import type { CareerRegion } from "@aegis/shared/career/CareerRegion";
import { useState } from "react";
import { findNextCareerFoe } from "@/career/findNextCareerFoe";
import { getCareerRegionScene } from "@/career/getCareerRegionScene";
import { CareerBossStage } from "@/career/journey/CareerBossStage";
import { CareerRegionPanel } from "@/career/journey/CareerRegionPanel";
import { findJourneyArea } from "@/career/journey/findJourneyArea";
import { getTrailStopState } from "@/career/journey/trail/getTrailStopState";
import { TrailStopState } from "@/career/journey/trail/TrailStopState";
import { CareerScene } from "@/career/shell/CareerScene";

type Props = {
  victories: readonly string[];
  goals: readonly string[];
  regionId: string | undefined;
  onSelectRegion: (regionId: string) => void;
  onSelectFoe: (foeId: string) => void;
};

export function CareerJourneyList({ victories, goals, regionId, onSelectRegion, onSelectFoe }: Props) {
  const next = findNextCareerFoe({ victories });
  const region = findJourneyArea(regionId) ?? careerRegions.at(-1)!;
  const [selectedId, setSelectedId] = useState(() => getFirstFoeId(region));

  function getFirstFoeId({ foes }: CareerRegion): string {
    return (foes.find(({ id }) => id === next?.foe.id) ?? foes[0]!).id;
  }

  return (
    <CareerScene className="career-journey" image={getCareerRegionScene({ region })}>
      {region.isPostgame ? (
        <CareerBossStage
          region={region}
          foeId={selectedId}
          isLocked={
            getTrailStopState({ foeId: selectedId, victories, currentFoeId: next?.foe.id }) ===
            TrailStopState.LOCKED.value
          }
        />
      ) : null}
      <CareerRegionPanel
        region={region}
        victories={victories}
        goals={goals}
        currentFoeId={next?.foe.id}
        selectedFoeId={selectedId}
        onSelectRegion={(target) => {
          onSelectRegion(target.id);
          setSelectedId(getFirstFoeId(target));
        }}
        onSelectFoe={setSelectedId}
        onOpenFoe={onSelectFoe}
      />
    </CareerScene>
  );
}
