import type { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { CareerSection } from "@/career/CareerSection";
import type { CareerLeague, CareerProfile } from "@aegis/shared/career/CareerContracts";
import type { DeckListing } from "@/game/decks";
import type { CareerOpeningOrder } from "@/career/boosters/CareerOpeningOrder";
import { careerApi } from "@/career/careerApi";
import type { CareerRoute } from "@/career/CareerRoute";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { CareerLeagueBoosters } from "@/career/league/CareerLeagueBoosters";
import type { CareerLeagueGame } from "@/career/league/CareerLeagueGame";
import { CareerLeagueMain } from "@/career/league/CareerLeagueMain";
import { CareerLeagueWelcome } from "@/career/league/CareerLeagueWelcome";
import { CareerStandings } from "@/career/league/CareerStandings";
import { LeagueDesk } from "@/career/league/LeagueDesk";
import { CareerNoticeSlot } from "@/career/shell/CareerNoticeSlot";
import { CareerScene } from "@/career/shell/CareerScene";
import type { RunCareerAction } from "@/career/useCareer";
import "@/career/league/league.css";

type Props = {
  desk: string | undefined;
  onStarter: (starter: CareerStarter) => void;
  accountDecks: readonly DeckListing[];
  league: CareerLeague;
  profile: CareerProfile;
  busy: boolean;
  run: RunCareerAction;
  onNavigate: (route: CareerRoute) => void;
  onOpenPacks: (order: CareerOpeningOrder) => void;
  onPlay: (game: CareerLeagueGame) => void;
};

export function CareerLeaguePage({
  desk,
  onStarter,
  accountDecks,
  league,
  profile,
  busy,
  run,
  onNavigate,
  onOpenPacks,
  onPlay,
}: Props) {
  const { entry, standings } = league;
  const image = getCityStillPath({ name: "ranked" });

  if (!entry) {
    return (
      <CareerScene className="career-league" image={image}>
        <CareerNoticeSlot floating />
        <CareerLeagueWelcome
          league={league}
          profile={profile}
          accountDecks={accountDecks}
          busy={busy}
          onJoin={async (choice) => {
            const next = await run(() => careerApi.joinLeague({ ...choice, season: league.season }));
            if (next?.league.entry?.starter) {
              onStarter(next.league.entry.starter);
            }
          }}
        />
      </CareerScene>
    );
  }
  switch (desk) {
    case LeagueDesk.STANDINGS.value:
      return (
        <CareerScene className="career-desk" image={getCityStillPath({ name: "standings" })}>
          <CareerNoticeSlot floating />
          <CareerStandings season={league.season} endsAt={league.endsAt} standings={standings} />
        </CareerScene>
      );
    case LeagueDesk.BOOSTERS.value:
      return (
        <CareerScene className="career-league" image={image}>
          <CareerNoticeSlot floating />
          <CareerLeagueBoosters
            league={league}
            entry={entry}
            victories={profile.victories}
            busy={busy}
            onClaim={(order) => run(() => careerApi.claimLeaguePacks({ ...order, season: league.season }))}
            onBack={() => onNavigate({ section: CareerSection.LEAGUE.value })}
            onOpenPacks={onOpenPacks}
          />
        </CareerScene>
      );
    default:
      return (
        <CareerScene className="career-league" image={image}>
          <CareerLeagueMain
            league={league}
            journeyDecks={profile.collection.decks}
            onNavigate={onNavigate}
            onPlay={onPlay}
          />
        </CareerScene>
      );
  }
}
