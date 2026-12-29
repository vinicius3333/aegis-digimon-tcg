import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import type { CareerShopStarter, CareerShopStarterEntry } from "@aegis/shared/career/CareerShopStarter";
import { getCareerOpenStarters } from "@aegis/shared/career/getCareerOpenStarters";
import { CareerStarterBox } from "@/career/start/CareerStarterBox";
import { CareerStarterDeckView } from "@/career/deckView/CareerStarterDeckView";
import { CareerButton } from "@/career/shell/CareerButton";
import { HudIcon } from "@/career/shell/HudIcon";
import { useState } from "react";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  profile: CareerProfile;
  busy: boolean;
  onBuy: (starter: CareerShopStarter) => void;
  onReplay: (starter: CareerShopStarter) => void;
};

export function CareerStarterShelf({ profile, busy, onBuy, onReplay }: Props) {
  const { t, locale } = useTranslation();
  const [viewed, setViewed] = useState<CareerShopStarterEntry>();
  const price = careerEconomy.starterPrice.toLocaleString(locale);
  const missingBits = careerEconomy.starterPrice - profile.bits;
  const buyText =
    missingBits > 0
      ? t("career.shop.short", { count: missingBits.toLocaleString(locale) })
      : t("career.shop.starterBuy", { price });

  const starters = getCareerOpenStarters(profile).sort(
    (first, second) => Number(isOwned(first)) - Number(isOwned(second)),
  );

  function isOwned({ value }: CareerShopStarterEntry): boolean {
    return profile.starters.includes(value);
  }

  function renderOffer(starter: CareerShopStarterEntry) {
    return isOwned(starter) ? (
      <div className="career-starter-owned">
        <span className="career-badge" data-tone="good">
          <HudIcon name="check" size={18} />
          {t("career.shop.starterOwned")}
        </span>
        <button
          className="career-chip-button"
          type="button"
          aria-label={`${t("career.shop.replayStarter")}: ${starter.deckName}`}
          onClick={() => {
            playSound("nav");
            setViewed(undefined);
            onReplay(starter.value);
          }}
        >
          {t("career.shop.replayStarter")}
        </button>
      </div>
    ) : (
      <CareerButton
        isMain
        disabled={busy || missingBits > 0}
        label={`${buyText}: ${starter.deckName}`}
        value={missingBits > 0 ? undefined : <PriceTag price={price} />}
        onClick={() => onBuy(starter.value)}
      >
        {missingBits > 0 ? buyText : t("career.shop.buyAction")}
      </CareerButton>
    );
  }

  return (
    <>
      <ul className="career-starter-shelf career-desk__scroll">
        {starters.map((starter) => (
          <li key={starter.value} data-owned={isOwned(starter) || undefined}>
            <CareerStarterBox product={starter} />
            <div>
              <header>
                <strong>
                  <small>ST-{starter.productId.slice(2)}</small> {starter.deckName}
                </strong>
                <button
                  type="button"
                  className="career-chip-button"
                  aria-haspopup="dialog"
                  aria-label={`${t("deck.exportTabText")}: ${starter.deckName}`}
                  onClick={() => {
                    playSound("nav");
                    setViewed(starter);
                  }}
                >
                  {t("deck.exportTabText")}
                </button>
              </header>
              {renderOffer(starter)}
            </div>
          </li>
        ))}
      </ul>
      {viewed ? (
        <CareerStarterDeckView starter={viewed} onClose={() => setViewed(undefined)}>
          {renderOffer(viewed)}
        </CareerStarterDeckView>
      ) : null}
    </>
  );
}

type PriceTagProps = { price: string };

function PriceTag({ price }: PriceTagProps) {
  return (
    <>
      <HudIcon name="bits" />
      {price}
    </>
  );
}
