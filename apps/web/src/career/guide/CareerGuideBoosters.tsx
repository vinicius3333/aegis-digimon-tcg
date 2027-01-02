import { findBoosterProduct } from "@aegis/shared/packOpening/findBoosterProduct";
import type { CSSProperties } from "react";

type Props = { productIds: readonly string[] };

export function CareerGuideBoosters({ productIds }: Props) {
  return (
    <span className="career-guide__boosters">
      {productIds.map((id, index) => (
        <img
          key={index}
          src={findBoosterProduct(id)?.coverUrl}
          alt=""
          draggable={false}
          style={{ "--place": index - (productIds.length - 1) / 2, "--order": index } as CSSProperties}
        />
      ))}
    </span>
  );
}
