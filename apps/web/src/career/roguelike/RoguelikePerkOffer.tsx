import type { Perk } from "@aegis/shared/roguelike/Perk";
import type { RoguelikeRun } from "@aegis/shared/roguelike/RoguelikeRun";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import { arenaScene } from "@/career/roguelike/arenaScene";
import { RoguelikePerkRow } from "@/career/roguelike/RoguelikePerkRow";
import { RoguelikePlate } from "@/career/roguelike/RoguelikePlate";
import { RoguelikeTrack } from "@/career/roguelike/RoguelikeTrack";
import { CareerNoticeSlot } from "@/career/shell/CareerNoticeSlot";
import { CareerScene } from "@/career/shell/CareerScene";
import { PerkPicker } from "@/game/perks/PerkPicker";
import { usePerkWords } from "@/game/perks/usePerkWords";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { run: RoguelikeRun; busy: boolean; onChoose: (perk: Perk) => void };

export function RoguelikePerkOffer({ run, busy, onChoose }: Props) {
  const { t } = useTranslation();
  const getPerkWords = usePerkWords();
  const { perks, offer } = run;
  const replaced = perks.length === roguelikeRules.heldPerks ? perks[0] : undefined;
  return (
    <CareerScene className="arena-draft" image={arenaScene}>
      <RoguelikePlate title={t("roguelike.perk.title")}>
        <RoguelikeTrack run={run} />
      </RoguelikePlate>
      <PerkPicker perks={offer} isBusy={busy} onChoose={onChoose} />
      {perks.length > 0 ? (
        <RoguelikePerkRow perks={perks}>
          {replaced ? <p>{t("roguelike.perk.replaces", { perk: getPerkWords(replaced).name })}</p> : null}
        </RoguelikePerkRow>
      ) : null}
      <CareerNoticeSlot />
    </CareerScene>
  );
}
