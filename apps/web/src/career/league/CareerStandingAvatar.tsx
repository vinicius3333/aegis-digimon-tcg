import type { CareerLeagueStanding } from "@aegis/shared/career/CareerContracts";
import { getRankedTier } from "@aegis/shared/ranked/getRankedTier";
import { CareerAvatar } from "@/career/CareerAvatar";
import { careerPodiumTiers } from "@/career/league/careerPodiumTiers";
import "@/ranked/ranked.css";

type Props = { player: CareerLeagueStanding; size: number };

export function CareerStandingAvatar({ player, size }: Props) {
  const { place, avatarId, avatarUrl, displayName, rating } = player;
  const tier = careerPodiumTiers[place - 1] ?? getRankedTier(rating);
  return (
    <div className="career-standing-avatar ranked-equipped" data-tier={tier} title={displayName}>
      <CareerAvatar name={displayName} avatarId={avatarId} avatarUrl={avatarUrl} size={size} />
    </div>
  );
}
