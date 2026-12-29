import { useState } from "react";
import { useFrame } from "@react-three/fiber";
import { cityStandShape } from "@/career/city/places/cityStandShape";
import type { CityStarter } from "@/career/city/scene/starters/CityStarter";
import { cityStarterFocus } from "@/career/city/scene/starters/cityStarterFocus";
import { getCityStarterSpot } from "@/career/city/scene/starters/getCityStarterSpot";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";
import { NamedStandee } from "@/career/standee/NamedStandee";

const ROUND = Math.PI * 2;

type Props = { starter: CityStarter; turn: number; light: number; night: TrailVector; reducedMotion: boolean };

export function CityStarterStandee({ starter, turn, light, night, reducedMotion }: Props) {
  const [move] = useState(() => ({ from: turn, to: turn, share: 1, spot: getCityStarterSpot(turn) }));

  useFrame(({ invalidate }, delta) => {
    if (move.to !== turn) {
      move.from += (move.to - move.from) * move.share;
      move.to = turn;
      move.from = turn - (turn - move.from - ROUND * Math.round((turn - move.from) / ROUND));
      move.share = 0;
    }
    if (move.share === 1) {
      return;
    }
    move.share = reducedMotion ? 1 : Math.min(1, move.share + Math.min(delta, 0.05) / cityStarterFocus.seconds);
    Object.assign(move.spot, getCityStarterSpot(move.from + (move.to - move.from) * move.share));
    invalidate();
  });

  return (
    <NamedStandee
      {...cityStandShape}
      name={starter.name}
      spot={move.spot}
      isSelected={turn === 0}
      isClear
      isShowcase
      light={light}
      night={night}
      reducedMotion={reducedMotion}
    />
  );
}
