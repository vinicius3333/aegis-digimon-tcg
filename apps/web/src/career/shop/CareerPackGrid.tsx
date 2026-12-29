import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { findBoosterProduct } from "@aegis/shared/packOpening/findBoosterProduct";
import { useEffect, useRef, type CSSProperties } from "react";
import { getCareerProductName } from "@/career/getCareerProductName";
import { HudAmount } from "@/career/shell/HudAmount";
import { countOwnedPackCards } from "@/career/shop/countOwnedPackCards";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/shop/shop.css";

type Props = {
  productIds: readonly string[];
  owned?: CareerCounts;
  price?: number;
  quantities?: CareerCounts;
  selectedId: string | undefined;
  onSelect: (productId: string) => void;
};

export function CareerPackGrid({ productIds, owned, price, quantities, selectedId, onSelect }: Props) {
  const { t, locale } = useTranslation();
  const priceText = price?.toLocaleString(locale);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    list.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView?.({ block: "nearest" });
  }, [selectedId]);

  function renderProgress(productId: string) {
    if (!owned) {
      return null;
    }
    const progress = countOwnedPackCards({ productId, owned });
    return (
      <>
        <small>
          <HudAmount
            icon="card"
            size={16}
            value={`${progress.owned}/${progress.total}`}
            label={t("career.shop.owned", progress)}
          />
        </small>
        <i style={{ "--owned-share": progress.owned / progress.total } as CSSProperties} aria-hidden="true" />
      </>
    );
  }

  return (
    <ul ref={list} className="career-packs career-desk__scroll">
      {productIds.map((productId) => (
        <li key={productId}>
          <button
            type="button"
            aria-pressed={productId === selectedId}
            onClick={() => {
              playSound("nav");
              onSelect(productId);
            }}
          >
            <img src={findBoosterProduct(productId)?.coverUrl} alt="" loading="lazy" draggable={false} />
            <span className="career-packs__ledge">
              {priceText ? (
                <HudAmount icon="bits" size={18} value={priceText} label={t("career.bits", { count: priceText })} />
              ) : null}
            </span>
            <span className="career-packs__copy">
              <strong>{getCareerProductName(productId)}</strong>
              {quantities ? <b>×{quantities[productId]}</b> : null}
              {renderProgress(productId)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
