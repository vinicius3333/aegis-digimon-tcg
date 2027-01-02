import { getBoosterBoxModel } from "@aegis/shared/packOpening/getBoosterBoxModel";
import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import type { BoosterProduct } from "@aegis/shared/packOpening/BoosterProduct";
import { getCareerPackPool } from "@aegis/shared/career/getCareerPackPool";
import { useMemo, useState } from "react";
import { CareerPackCards } from "@/career/boosters/CareerPackCards";
import { getCareerProductName } from "@/career/getCareerProductName";
import { CareerDialog } from "@/career/shell/CareerDialog";
import { getCareerOddsRate } from "@/career/shop/getCareerOddsRate";
import { useTranslation } from "@/i18n/useTranslation";
import { listBoosterOdds } from "@/packOpening/boosterTab/listBoosterOdds";

type Props = { product: BoosterProduct; owned: CareerCounts; onClose: () => void };

export function CareerPackOdds({ product, owned, onClose }: Props) {
  const { t } = useTranslation();
  const [showOdds, setShowOdds] = useState(false);
  const cards = useMemo(() => getCareerPackPool(product), [product]);
  const odds = useMemo(() => {
    const setId = product.value;
    const model = getBoosterBoxModel({ setId });
    return model ? listBoosterOdds({ setId, cards, model }) : [];
  }, [product, cards]);
  return (
    <CareerDialog
      className="career-odds"
      badge={
        <button type="button" className="career-chip-button" onClick={() => setShowOdds(!showOdds)}>
          {t(showOdds ? "career.shop.contents" : "career.shop.odds")}
        </button>
      }
      title={`${getCareerProductName(product.value)} · ${t("sealed.product.availability")}`}
      onClose={onClose}
    >
      <div hidden={showOdds} className="career-odds__cards">
        <CareerPackCards cards={cards} owned={owned} />
      </div>
      {showOdds ? (
        <div className="career-dialog__scroll">
          <p className="career-desk__text">{t("career.shop.priority")}</p>
          <dl>
            <div>
              <dt>{t("career.shop.perPack")}</dt>
              <dd>{t("career.shop.perPackValue", { count: product.cardsPerPack })}</dd>
            </div>
            {odds.map((entry) =>
              "perBox" in entry ? (
                <div key={entry.kind.value}>
                  <dt>{t(entry.kind.labelKey)}</dt>
                  <dd>{t("career.shop.rate", getCareerOddsRate({ perBox: entry.perBox }))}</dd>
                </div>
              ) : null,
            )}
          </dl>
        </div>
      ) : null}
    </CareerDialog>
  );
}
