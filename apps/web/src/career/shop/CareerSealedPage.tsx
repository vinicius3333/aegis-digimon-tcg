import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { getCityStillPath } from "@/career/city/stills/getCityStillPath";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerPanelScene } from "@/career/shell/CareerPanelScene";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";
import { CareerSealedPacks } from "@/career/shop/CareerSealedPacks";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  packs: CareerCounts;
  busy: boolean;
  onOpen: (packs: readonly CareerPackOrder[]) => void;
  onShop: () => void;
};

export function CareerSealedPage({ packs, busy, onOpen, onShop }: Props) {
  const { t } = useTranslation();
  const isEmpty = Object.values(packs).every((count) => count <= 0);
  return (
    <CareerPanelScene image={getCityStillPath({ name: "shop" })} label={t("career.home.boosters")}>
      <CareerSealedPacks packs={packs} busy={busy} onOpen={onOpen} />
      {isEmpty ? (
        <CareerButton isMain icon="shop" onClick={onShop}>
          {t("career.tab.shop")}
        </CareerButton>
      ) : null}
    </CareerPanelScene>
  );
}
