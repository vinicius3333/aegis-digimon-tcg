import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import type { RoguelikeRun } from "@aegis/shared/roguelike/RoguelikeRun";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import { useId, useState } from "react";
import { CareerConfirmDialog } from "@/career/CareerConfirmDialog";
import type { CareerRoute } from "@/career/CareerRoute";
import { useOpenCareerDecks } from "@/career/decks/useOpenCareerDecks";
import { RoguelikeDeck } from "@/career/roguelike/RoguelikeDeck";
import { RoguelikePanel } from "@/career/roguelike/RoguelikePanel";
import { RoguelikePlate } from "@/career/roguelike/RoguelikePlate";
import { RoguelikePrizeRow } from "@/career/roguelike/RoguelikePrizeRow";
import { RoguelikeScene } from "@/career/roguelike/RoguelikeScene";
import { RoguelikeTrack } from "@/career/roguelike/RoguelikeTrack";
import { CareerButton } from "@/career/shell/CareerButton";
import { PerkFace } from "@/game/perks/PerkFace";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  run: RoguelikeRun;
  profile: Pick<CareerProfile, "victories" | "arenaWins" | "collection">;
  busy: boolean;
  onNavigate: (route: CareerRoute) => void;
  onPlay: (deckId: string) => void;
  onRetire: () => void;
};

export function RoguelikeReady({ run, profile, busy, onNavigate, onPlay, onRetire }: Props) {
  const { t } = useTranslation();
  const perksTitleId = useId();
  const [isRetiring, setIsRetiring] = useState(false);
  const { wins, perks, fullGames } = run;
  const { collection } = profile;
  const { deck, chooseDeck } = useOpenCareerDecks({ collection });
  return (
    <RoguelikeScene
      stage={
        <>
          <div className="career-nameplate arena-stage__title">
            <h2 id={perksTitleId}>{t("roguelike.perks.label")}</h2>
          </div>
          <ul className="perk-picker" aria-labelledby={perksTitleId}>
            {perks.map((perk) => (
              <li key={perk} className="perk-card">
                <PerkFace perk={perk} />
              </li>
            ))}
            {perks.length < roguelikeRules.heldPerks ? (
              <li className="arena-stage__slot">{t("roguelike.perks.slot")}</li>
            ) : null}
          </ul>
          <RoguelikeDeck collection={collection} deck={deck} onChoose={chooseDeck} onNavigate={onNavigate} />
        </>
      }
    >
      <RoguelikePlate title={t("roguelike.track.wins", { wins, total: roguelikeRules.winsToFinish })}>
        <RoguelikeTrack run={run} />
      </RoguelikePlate>
      <RoguelikePanel
        note={t("roguelike.prize.next")}
        run={{ wins: wins + 1, fullGames: fullGames + 1 }}
        profile={profile}
        wins={wins}
      />
      <div className="arena-run__actions">
        <CareerButton disabled={busy} hasPopup onClick={() => setIsRetiring(true)}>
          {t("roguelike.retire")}
        </CareerButton>
        <CareerButton isMain disabled={busy || !deck} onClick={() => deck && onPlay(deck.id)}>
          {t("roguelike.play")}
        </CareerButton>
      </div>
      {isRetiring ? (
        <CareerConfirmDialog
          title={t("roguelike.retire.title")}
          body={fullGames > 0 ? t("roguelike.retire.prize", { wins }) : t("roguelike.retire.nothing")}
          confirmLabel={t("roguelike.retire")}
          busy={busy}
          onConfirm={() => {
            setIsRetiring(false);
            onRetire();
          }}
          onClose={() => setIsRetiring(false)}
        >
          {fullGames > 0 ? <RoguelikePrizeRow run={run} victories={listCareerUnlocks(profile)} /> : null}
        </CareerConfirmDialog>
      ) : null}
    </RoguelikeScene>
  );
}
