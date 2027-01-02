import { useMemo, useState } from "react";
import { findNextCareerFoe } from "@/career/findNextCareerFoe";
import { CareerJourneyList } from "@/career/journey/CareerJourneyList";
import { findJourneyArea } from "@/career/journey/findJourneyArea";
import { CareerTrail } from "@/career/journey/trail/CareerTrail";
import { ClientErrorBoundary } from "@/clientErrors/ClientErrorBoundary";
import { isWebGlAvailable } from "@/game/arena3d/isWebGlAvailable";

type Props = {
  victories: readonly string[];
  goals: readonly string[];
  regionId: string | undefined;
  onSelectFoe: (foeId: string) => void;
};

export function CareerJourney({ regionId, ...props }: Props) {
  const canShowTrail = useMemo(isWebGlAvailable, []);
  const [openId, setOpenId] = useState(
    () => (findJourneyArea(regionId) ?? findNextCareerFoe({ victories: props.victories })?.region)?.id,
  );
  const shared = { ...props, regionId: openId, onSelectRegion: setOpenId };
  const list = <CareerJourneyList {...shared} />;
  if (!canShowTrail || findJourneyArea(openId)?.isPostgame) {
    return list;
  }
  return (
    <ClientErrorBoundary fallback={list}>
      <CareerTrail {...shared} />
    </ClientErrorBoundary>
  );
}
