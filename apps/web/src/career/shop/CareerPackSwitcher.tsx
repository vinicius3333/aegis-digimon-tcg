import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { findBoosterProduct } from "@aegis/shared/packOpening/findBoosterProduct";
import { getCareerProductName } from "@/career/getCareerProductName";
import { playSound } from "@/design/sound";
import "@/career/shop/shop.css";

type Props = {
  productIds: readonly string[];
  counts: CareerCounts;
  selectedId: string;
  onSelect: (productId: string) => void;
};

export function CareerPackSwitcher({ productIds, counts, selectedId, onSelect }: Props) {
  return (
    <ul className="career-pack-switcher career-desk__scroll">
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
            <strong>{getCareerProductName(productId)}</strong>
            <span>×{counts[productId]}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
