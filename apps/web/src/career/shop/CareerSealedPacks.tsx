import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { useEffect, useState } from "react";
import { CareerOpenAllButton } from "@/career/boosters/CareerOpenAllButton";
import { CareerPackStage } from "@/career/boosters/CareerPackStage";
import { getCareerProductName } from "@/career/getCareerProductName";
import { CareerButton } from "@/career/shell/CareerButton";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";
import { CareerPackSwitcher } from "@/career/shop/CareerPackSwitcher";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { packs: CareerCounts; busy: boolean; onOpen: (packs: readonly CareerPackOrder[]) => void };

export function CareerSealedPacks({ packs, busy, onOpen }: Props) {
  const { t } = useTranslation();
  const [selectedId, setSelectedId] = useState<string>();
  const [isOpening, setIsOpening] = useState(false);
  const heldIds = Object.keys(packs).filter((productId) => (packs[productId] ?? 0) > 0);
  useEffect(() => {
    void import("@/packOpening/scene/PackOpeningScene").catch(() => undefined);
  }, []);
  const productId = selectedId && heldIds.includes(selectedId) ? selectedId : heldIds[0];
  if (!productId) {
    return <p className="career-desk__text">{t("career.shop.sealedNone")}</p>;
  }
  const several = Math.min(packs[productId] ?? 0, careerEconomy.boosterMaximum);
  const amounts = [...new Set([1, several])];

  function open(orders: readonly CareerPackOrder[]) {
    setIsOpening(true);
    onOpen(orders);
  }

  return (
    <>
      <CareerPackStage productId={productId} order={heldIds.indexOf(productId)} isPressed={isOpening && busy} />
      <CareerPackSwitcher productIds={heldIds} counts={packs} selectedId={productId} onSelect={setSelectedId} />
      <div className="career-desk__actions">
        {amounts.map((amount) => (
          <CareerButton
            key={amount}
            isMain={amount === several}
            disabled={busy}
            label={`${t("career.shop.openMany", { count: amount })}: ${getCareerProductName(productId)}`}
            onClick={() => open([{ productId, amount }])}
          >
            {t("career.shop.openMany", { count: amount })}
          </CareerButton>
        ))}
        <CareerOpenAllButton packs={packs} shown={several} disabled={busy} onOpen={open} />
      </div>
    </>
  );
}
