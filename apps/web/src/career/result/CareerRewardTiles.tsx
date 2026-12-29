import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { getCareerProductName } from "@/career/getCareerProductName";
import { CareerPackCovers } from "@/career/shell/CareerPackCovers";
import { useRef } from "react";
import { useCountUp } from "@/career/result/useCountUp";
import { useRewardFlight } from "@/career/result/useRewardFlight";
import { HudIcon } from "@/career/shell/HudIcon";
import { useTranslation } from "@/i18n/useTranslation";

const ICON_SIZE = 64;

type Props = { bits: number; data: number; packs: CareerCounts; goalPacks: number };

export function CareerRewardTiles({ bits, data, packs, goalPacks }: Props) {
  const { t, locale } = useTranslation();
  const list = useRef<HTMLUListElement>(null);
  useRewardFlight({ list });
  const shownBits = useCountUp({ target: bits });
  const shownData = useCountUp({ target: data });
  const products = Object.entries(packs);
  return (
    <>
      <ul ref={list} className="career-rewards" data-grouped={(data > 0 && products.length > 1) || undefined}>
        <li data-reward="bits" data-amount={bits}>
          <HudIcon name="bits" size={ICON_SIZE} />
          <b aria-hidden="true">+{shownBits.toLocaleString(locale)}</b>
          <span className="aegis-sr-only">{t("career.loot.bits", { count: bits.toLocaleString(locale) })}</span>
        </li>
        {data > 0 ? (
          <li data-reward="data" data-amount={data}>
            <HudIcon name="data" size={ICON_SIZE} />
            <b aria-hidden="true">+{shownData.toLocaleString(locale)}</b>
            <span className="aegis-sr-only">{t("career.data", { count: data.toLocaleString(locale) })}</span>
          </li>
        ) : null}
        {products.map(([id, count]) => (
          <li key={id} data-reward="booster" data-amount={count}>
            <CareerPackCovers productIds={[id]} size={ICON_SIZE} />
            <span>{getCareerProductName(id)}</span>
            <b aria-hidden="true">+{count}</b>
            <span className="aegis-sr-only">
              {count === 1 ? t("career.loot.packsOne") : t("career.loot.packsMany", { count })}
            </span>
          </li>
        ))}
      </ul>
      {goalPacks > 0 ? (
        <p className="career-rewards__mark">
          <HudIcon name="goal" size={20} />
          {t("career.loot.goal")}
        </p>
      ) : null}
    </>
  );
}
