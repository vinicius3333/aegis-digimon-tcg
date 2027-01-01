import type { CareerRegion } from "@aegis/shared/career/CareerRegion";
import { useRef } from "react";
import { CareerRivalStage } from "@/career/rivalStage/CareerRivalStage";
import { useStandeeRoom } from "@/career/rivalStage/useStandeeRoom";
import { lockedStandee } from "@/career/standee/lockedStandee";
import "@/career/journey/bossStage.css";

type Props = { region: CareerRegion; foeId: string; isLocked: boolean };

export function CareerBossStage({ region, foeId, isLocked }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const hasRoom = useStandeeRoom({ stage });
  const foe = region.foes.find(({ id }) => id === foeId) ?? region.foes[0]!;
  return (
    <CareerRivalStage ref={stage} regionId={region.id} name={isLocked ? lockedStandee : foe.name} hasRoom={hasRoom} />
  );
}
