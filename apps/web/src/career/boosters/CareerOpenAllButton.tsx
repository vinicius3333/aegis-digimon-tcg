import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { countCareerPacks } from "@/career/boosters/countCareerPacks";
import { listSealedPacks } from "@/career/boosters/listSealedPacks";
import { CareerButton } from "@/career/shell/CareerButton";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/boosters/openAll.css";

type Props = {
  packs: CareerCounts;
  shown: number;
  disabled: boolean;
  onOpen: (packs: readonly CareerPackOrder[]) => void;
};

export function CareerOpenAllButton({ packs, shown, disabled, onOpen }: Props) {
  const { t } = useTranslation();
  const sealed = listSealedPacks(packs);
  const total = countCareerPacks(sealed);
  if (total <= shown) {
    return null;
  }
  return (
    <CareerButton icon="booster" disabled={disabled} onClick={() => onOpen(sealed)}>
      {t("packOpening.openAll", { count: total })}
    </CareerButton>
  );
}
