import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import type { RoguelikeRun } from "@aegis/shared/roguelike/RoguelikeRun";
import { roguelikePrizes } from "@aegis/shared/roguelike/roguelikePrizes";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import { useState } from "react";
import { CareerConfirmDialog } from "@/career/CareerConfirmDialog";
import type { CareerRoute } from "@/career/CareerRoute";
import { useOpenCareerDecks } from "@/career/decks/useOpenCareerDecks";
import { RoguelikeDeck } from "@/career/roguelike/RoguelikeDeck";
import { RoguelikeLives } from "@/career/roguelike/RoguelikeLives";
import { RoguelikePanel } from "@/career/roguelike/RoguelikePanel";
import { RoguelikePlate } from "@/career/roguelike/RoguelikePlate";
import { RoguelikePrizeRow } from "@/career/roguelike/RoguelikePrizeRow";
import { RoguelikeScene } from "@/career/roguelike/RoguelikeScene";
import { CareerButton } from "@/career/shell/CareerButton";
import { PerkFace } from "@/game/perks/PerkFace";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  run: RoguelikeRun;
  profile: Pick<CareerProfile, "victories" | "collection">;
  busy: boolean;
  onNavigate: (route: CareerRoute) => void;
  onPlay: (deckId: string) => void;
  onRetire: () => void;
};

export function RoguelikeReady({ run, profile: { victories, collection }, busy, onNavigate, onPlay, onRetire }: Props) {
  const { t } = useTranslation();
  const [isRetiring, setIsRetiring] = useState(false);
  const { wins, hearts, perks, fullGames } = run;
  const { winBits: win, lossBits: loss } = roguelikePrizes;
  const { deck, chooseDeck } = useOpenCareerDecks({ collection });
  return (
    <RoguelikeScene
      stage={
        <>
          <ul className="perk-picker" aria-label={t("roguelike.perks.label")}>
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
        <RoguelikeLives lives={hearts} />
      </RoguelikePlate>
      <RoguelikePanel note={t("roguelike.ready.pay", { win, loss })} victories={victories} wins={wins}>
        {fullGames > 0 ? <RoguelikePrizeRow label={t("roguelike.prize.now")} run={run} victories={victories} /> : null}
        <RoguelikePrizeRow
          isGoal
          label={t("roguelike.prize.next")}
          run={{ wins: wins + 1, fullGames: 1 }}
          victories={victories}
        />
      </RoguelikePanel>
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
        />
      ) : null}
    </RoguelikeScene>
  );
}
