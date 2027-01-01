import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { useState } from "react";
import { flushSync } from "react-dom";
import { PadPulse } from "@/career/gamepad/PadPulse";
import { vibrateCareerPad } from "@/career/gamepad/vibrateCareerPad";
import { CareerBoosterPicker } from "@/career/result/CareerBoosterPicker";
import type { CareerPackChoice } from "@/career/result/CareerPackChoice";
import { CareerReceivedBoosters } from "@/career/result/CareerReceivedBoosters";
import { prepareFlight } from "@/career/result/prepareFlight";
import { CareerDialog } from "@/career/shell/CareerDialog";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/result/boosterChoice.css";

const PILE = ".career-received__pile img";
const PLAYER_BOOSTERS = ".career-tile .career-pack-covers img, .career-result__commands .career-pack-covers img";

type Props = {
  foeId: string;
  profile: CareerProfile;
  busy: boolean;
  onChoosePacks: (choice: CareerPackChoice) => Promise<boolean>;
  onOpenPacks: (packs: readonly CareerPackOrder[]) => void;
  onClose: () => void;
};

export function CareerBoosterDialog({ foeId, profile, busy, onChoosePacks, onOpenPacks, onClose }: Props) {
  const { t } = useTranslation();
  const [productId, setProductId] = useState<string>();
  const [receivedId, setReceivedId] = useState<string>();
  const amount = careerEconomy.bossChoicePacks;

  async function take(chosenId: string) {
    const fly = prepareFlight({ from: '.career-booster-picker [aria-pressed="true"] > img', to: PILE, amount });
    if (await onChoosePacks({ foeId, productId: chosenId })) {
      flushSync(() => setReceivedId(chosenId));
      playSound("success");
      vibrateCareerPad(PadPulse.REWARD.value);
      fly();
    }
  }

  function close() {
    const fly = prepareFlight({ from: PILE, to: PLAYER_BOOSTERS, amount });
    flushSync(onClose);
    fly();
  }

  return (
    <CareerDialog
      className={receivedId ? "career-choice-dialog career-choice-dialog--received" : "career-choice-dialog"}
      title={receivedId ? t("career.choice.received") : t("career.choice.title")}
      onClose={receivedId ? close : onClose}
    >
      {receivedId ? (
        <CareerReceivedBoosters
          productId={receivedId}
          busy={busy}
          onOpen={() => onOpenPacks([{ productId: receivedId, amount }])}
          onLater={close}
        />
      ) : (
        <CareerBoosterPicker
          foeId={foeId}
          profile={profile}
          busy={busy}
          productId={productId}
          onSelect={setProductId}
          onTake={() => {
            if (productId) {
              void take(productId);
            }
          }}
        />
      )}
    </CareerDialog>
  );
}
