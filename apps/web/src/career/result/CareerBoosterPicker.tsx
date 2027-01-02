import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { getCareerOpenProducts } from "@aegis/shared/career/getCareerOpenProducts";
import { listCareerUnlocks } from "@aegis/shared/career/listCareerUnlocks";
import { getCareerProductName } from "@/career/getCareerProductName";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerPackCovers } from "@/career/shell/CareerPackCovers";
import { moveMenuFocus } from "@/career/shell/moveMenuFocus";
import { CareerPackGrid } from "@/career/shop/CareerPackGrid";
import { countOwnedPackCards } from "@/career/shop/countOwnedPackCards";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  foeId: string;
  profile: CareerProfile;
  busy: boolean;
  productId: string | undefined;
  onSelect: (productId: string) => void;
  onTake: () => void;
};

export function CareerBoosterPicker({ foeId, profile, busy, productId, onSelect, onTake }: Props) {
  const { t, locale } = useTranslation();
  const { collection, choice } = profile;
  const count = careerEconomy.bossChoicePacks;
  const progress = productId ? countOwnedPackCards({ productId, owned: collection.cards }) : undefined;
  return (
    <div className="career-booster-picker">
      <div className="career-booster-picker__shelf" onKeyDown={moveMenuFocus}>
        <CareerPackGrid
          productIds={[...getCareerOpenProducts({ victories: listCareerUnlocks(profile) })].reverse()}
          owned={collection.cards}
          selectedId={productId}
          onSelect={onSelect}
        />
      </div>
      <footer>
        {productId && progress ? (
          <p key={productId} role="status">
            <CareerPackCovers productIds={[productId]} size={34} />
            <strong>{t("career.choice.amount", { count, set: getCareerProductName(productId) })}</strong>
            <small>
              {t("career.choice.missing", { count: (progress.total - progress.owned).toLocaleString(locale) })}
            </small>
          </p>
        ) : (
          <p>{t("career.choice.pending", { name: findCareerFoe(foeId)?.foe.name ?? "", count })}</p>
        )}
        <CareerButton isMain disabled={busy || !productId || choice?.foeId !== foeId} onClick={onTake}>
          {t("career.choice.take")}
        </CareerButton>
      </footer>
    </div>
  );
}
