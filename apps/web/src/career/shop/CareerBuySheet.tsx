import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import type { BoosterProduct } from "@aegis/shared/packOpening/BoosterProduct";
import { useEffect, useRef, useState } from "react";
import { CareerStepper } from "@/career/CareerStepper";
import { getCareerProductName } from "@/career/getCareerProductName";
import { CareerButton } from "@/career/shell/CareerButton";
import { HudAmount } from "@/career/shell/HudAmount";
import { HudIcon } from "@/career/shell/HudIcon";
import { useExitMotion } from "@/career/shell/useExitMotion";
import { CareerPackOdds } from "@/career/shop/CareerPackOdds";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";
import { countOwnedPackCards } from "@/career/shop/countOwnedPackCards";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  product: BoosterProduct;
  profile: CareerProfile;
  busy: boolean;
  onBuy: (order: CareerPackOrder) => void;
  onClose: () => void;
};

export function CareerBuySheet({ product, profile, busy, onBuy, onClose }: Props) {
  const { t, locale } = useTranslation();
  const [requested, setRequested] = useState(1);
  const [isShowingOdds, setIsShowingOdds] = useState(false);
  const sheet = useRef<HTMLElement>(null);
  useExitMotion({ mark: sheet, layer: ".career-buy", floatsIn: ".career-shell" });
  const name = getCareerProductName(product.value);
  const price = careerEconomy.boosterPrice;
  const affordable = Math.floor(profile.bits / price);
  const maximum = Math.max(1, Math.min(careerEconomy.boosterMaximum, affordable));
  const amount = Math.min(requested, maximum);
  const total = (price * amount).toLocaleString(locale);
  const progress = countOwnedPackCards({ productId: product.value, owned: profile.collection.cards });

  useEffect(() => sheet.current?.focus({ preventScroll: true }), []);

  return (
    <section ref={sheet} className="career-window career-buy" aria-label={name} tabIndex={-1}>
      <img className="career-buy__pack" src={product.coverUrl} alt="" draggable={false} />
      <header>
        <h2>{name}</h2>
        <HudAmount
          icon="card"
          size={20}
          value={`${progress.owned}/${progress.total}`}
          label={t("career.shop.owned", progress)}
        />
        <button
          type="button"
          className="career-icon-button"
          aria-label={t("common.close")}
          onClick={() => {
            playSound("nav");
            onClose();
          }}
        >
          <HudIcon name="close" size={20} />
        </button>
      </header>
      <div>
        <CareerStepper label={t("career.shop.amount")} value={amount} maximum={maximum} onChange={setRequested} />
        <button
          type="button"
          className="career-chip-button"
          aria-haspopup="dialog"
          onClick={() => {
            playSound("nav");
            setIsShowingOdds(true);
          }}
        >
          {t("sealed.product.availability")}
        </button>
      </div>
      {affordable < 1 ? (
        <CareerButton isMain disabled onClick={() => undefined}>
          {t("career.shop.short", { count: (price - profile.bits).toLocaleString(locale) })}
        </CareerButton>
      ) : (
        <CareerButton
          isMain
          disabled={busy}
          label={t("career.shop.buy", { price: total })}
          value={
            <>
              <HudIcon name="bits" />
              {total}
            </>
          }
          onClick={() => {
            onBuy({ productId: product.value, amount });
            setRequested(1);
          }}
        >
          {t("career.shop.buyAction")}
        </CareerButton>
      )}
      {isShowingOdds ? (
        <CareerPackOdds product={product} owned={profile.collection.cards} onClose={() => setIsShowingOdds(false)} />
      ) : null}
    </section>
  );
}
