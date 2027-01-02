import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import type { RefObject } from "react";
import { careerDeckPreference } from "@/career/careerDeckPreference";
import { careerOpenFormat } from "@/career/careerOpenFormat";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { CareerDecks } from "@/career/decks/CareerDecks";
import { RoguelikePerkRow } from "@/career/roguelike/RoguelikePerkRow";
import type { CareerLeaveGuard } from "@/career/shell/CareerLeaveGuard";
import type { ShowCareerNotice } from "@/career/shell/ShowCareerNotice";
import type { RunCareerAction } from "@/career/useCareer";
import type { DeckListing } from "@/game/decks";

const formats = [careerOpenFormat];

type Props = {
  id: string | undefined;
  profile: CareerProfile;
  accountDecks: readonly DeckListing[];
  busy: boolean;
  run: RunCareerAction;
  leaveGuard: RefObject<CareerLeaveGuard | undefined>;
  onNotice: ShowCareerNotice;
  onNavigate: (route: CareerRoute) => void;
};

export function RoguelikeDecks({ profile, onNavigate, ...shared }: Props) {
  const perks = profile.roguelike?.perks ?? [];

  function openPlace({ section, id }: CareerRoute) {
    if (section !== CareerSection.DECKS.value) {
      onNavigate({ section, id });
    } else if (id) {
      onNavigate({ section: CareerSection.ROGUELIKE_DECKS.value, id });
    } else {
      onNavigate({ section: CareerSection.ROGUELIKE.value });
    }
  }

  return (
    <CareerDecks
      {...shared}
      profile={profile}
      collection={profile.collection}
      formats={formats}
      format={careerOpenFormat}
      header={perks.length > 0 ? <RoguelikePerkRow perks={perks} /> : undefined}
      onNavigate={openPlace}
      onLegalSave={careerDeckPreference.save}
    />
  );
}
