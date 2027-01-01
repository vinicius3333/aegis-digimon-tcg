import type { Perk } from "@aegis/shared/roguelike/Perk";
import { useEffect, useState } from "react";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerVersus } from "@/career/versus/CareerVersus";
import type { PlayerIdentity } from "@/design/primitives";
import { usePerkWords } from "@/game/perks/usePerkWords";
import { useTranslation } from "@/i18n/useTranslation";
import "@/game/career/roguelikeQueue.css";

const BOT_OFFER_MS = 10_000;

type Props = {
  player: Pick<PlayerIdentity, "name" | "avatarId" | "avatarUrl">;
  perks: readonly Perk[];
  onPlayBot: (() => Promise<void>) | undefined;
};

export function RoguelikeQueue({ player, perks, onPlayBot }: Props) {
  const { t } = useTranslation();
  const getPerkWords = usePerkWords();
  const [isBotOffered, setIsBotOffered] = useState(false);
  const [isCalling, setIsCalling] = useState(false);
  const canPlayBot = onPlayBot !== undefined;

  useEffect(() => {
    const timer = window.setTimeout(() => setIsBotOffered(true), BOT_OFFER_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="roguelike-queue">
      <CareerVersus
        player={player}
        title={player.name}
        note={perks.map((perk) => getPerkWords(perk).name).join(" + ")}
      />
      {isBotOffered && canPlayBot ? (
        <div className="roguelike-queue__bot">
          <p>{t("roguelike.queue.botNote")}</p>
          <CareerButton
            disabled={isCalling}
            onClick={() => {
              setIsCalling(true);
              void onPlayBot().finally(() => setIsCalling(false));
            }}
          >
            {t("roguelike.queue.bot")}
          </CareerButton>
        </div>
      ) : null}
    </div>
  );
}
