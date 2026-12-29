import { findBoosterProduct } from "@aegis/shared/packOpening/findBoosterProduct";
import { getCareerProductName } from "@/career/getCareerProductName";

const fallback = "/career-hud/icons/booster.webp";

type Props = { productIds: readonly string[]; size: number };

export function CareerPackCovers({ productIds, size }: Props) {
  return (
    <span className="career-pack-covers" style={{ fontSize: size }} aria-hidden="true">
      {productIds.map((id) => (
        <img
          key={id}
          src={findBoosterProduct(id)?.coverUrl || fallback}
          title={getCareerProductName(id)}
          alt=""
          draggable={false}
          onError={({ currentTarget }) => {
            if (currentTarget.getAttribute("src") !== fallback) {
              currentTarget.src = fallback;
            }
          }}
        />
      ))}
    </span>
  );
}
