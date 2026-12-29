import { getCareerStarterMain } from "@aegis/shared/career/getCareerStarterMain";
import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import type { CareerScope } from "@aegis/shared/career/CareerScope";
import type { CareerShopStarterEntry } from "@aegis/shared/career/CareerShopStarter";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { useEffect, useRef, type CSSProperties } from "react";
import { CareerBoosters } from "@/career/boosters/CareerBoosters";
import { CareerPackCards } from "@/career/boosters/CareerPackCards";
import { openingPreference } from "@/career/boosters/openingPreference";
import { CareerButton } from "@/career/shell/CareerButton";
import { HudIcon } from "@/career/shell/HudIcon";
import { motionPreference } from "@/design/motion/motionPreference";
import { playSound } from "@/design/sound";
import { paletteFor } from "@/design/theme";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/start/starterOpening.css";

type Props = {
  scope: CareerScope;
  product: CareerShopStarterEntry;
  owned: CareerCounts;
  isReplay?: boolean;
  onClose: () => void;
};

function countCards(entries: readonly (readonly [string, number])[]) {
  return entries.reduce((sum, [, count]) => sum + count, 0);
}

export function CareerStarterOpening({ scope, product, owned, isReplay, onClose }: Props) {
  const { t } = useTranslation();
  const { skipAnimations } = openingPreference.useOptions();
  const isReduced = motionPreference.useReduced();
  const title = useRef<HTMLHeadingElement>(null);
  const { eggs, productId, deckName, aceCardId } = product;
  const main = getCareerStarterMain({ starter: product, scope });
  const counts: CareerCounts = {};
  for (const [cardId, count] of [...main, ...eggs]) {
    counts[cardId] = (counts[cardId] ?? 0) + count;
  }
  const ids = Object.keys(counts);
  const cards = ids.map((id) => getCardDefinition(id)!);
  const added = isReplay ? undefined : new Set(ids.filter((id) => owned[id] === counts[id]));
  const tone = paletteFor(getCardDefinition(aceCardId)?.colors);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, [productId]);
  const totals = (
    <div className="career-starter-opening__totals">
      <span>{t("deck.mainSection", { count: countCards(main) })}</span>
      <span>{t("deck.eggSection", { count: countCards(eggs) })}</span>
    </div>
  );
  const summary = (
    <main className="career-starter-opening__collection" aria-label={deckName}>
      {totals}
      <CareerPackCards cards={cards} owned={owned} newCardIds={added} deckCounts={counts} />
      <CareerButton isMain onClick={onClose}>
        {t("career.result.continue")}
      </CareerButton>
    </main>
  );
  return (
    <div
      className="career-starter-opening"
      style={{ "--deck-tone": tone.base, "--deck-columns": Math.ceil(cards.length / 2) } as CSSProperties}
    >
      <header className="career-starter-opening__title">
        <button
          type="button"
          aria-label={t("mobile.back")}
          onClick={() => {
            playSound("nav");
            onClose();
          }}
        >
          <HudIcon name="previous" size={26} />
        </button>
        <h1 ref={title} tabIndex={-1}>
          <small>ST-{productId.slice(2)}</small>
          {deckName}
        </h1>
      </header>
      {isReduced || skipAnimations ? (
        summary
      ) : (
        <CareerBoosters
          opening={{ scope, productId, packs: [cards], newCardIds: added ?? new Set() }}
          owned={owned}
          starter={{ product, summary, counts, totals }}
          onBack={onClose}
        />
      )}
    </div>
  );
}
