import { findBoosterProduct } from "@aegis/shared/packOpening/findBoosterProduct";
import { useState } from "react";
import { CareerLivePack } from "@/career/boosters/CareerLivePack";

type Shown = { productId: string; order: number };

type Props = Shown & { isPressed: boolean };

export function CareerPackStage({ productId, order, isPressed }: Props) {
  const [shown, setShown] = useState<{ now: Shown; before?: Shown }>({ now: { productId, order } });
  if (shown.now.productId !== productId) {
    setShown({ now: { productId, order }, before: shown.now });
  }
  const { now, before } = shown;
  const isForward = !before || now.order >= before.order;

  function renderPack(id: string) {
    return <CareerLivePack coverUrl={findBoosterProduct(id)?.coverUrl ?? ""} isPressed={isPressed} />;
  }

  return (
    <div className="career-stage-pack" data-back={!isForward || undefined} aria-hidden="true">
      {before && before.productId !== productId ? (
        <div key={before.productId} className="career-stage-pack__slide" data-leaving>
          {renderPack(before.productId)}
        </div>
      ) : null}
      <div
        key={productId}
        className="career-stage-pack__slide"
        data-shared-pack
        data-arriving={before ? true : undefined}
      >
        {renderPack(productId)}
      </div>
    </div>
  );
}
