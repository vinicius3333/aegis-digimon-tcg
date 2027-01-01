import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { useState } from "react";
import { getCareerProductName } from "@/career/getCareerProductName";
import { CareerDialog } from "@/career/shell/CareerDialog";
import { CareerPackCovers } from "@/career/shell/CareerPackCovers";
import { HudIcon } from "@/career/shell/HudIcon";
import type { HudIconName } from "@/career/shell/HudIconName";
import { useTranslation } from "@/i18n/useTranslation";

type Item = { icon: HudIconName; count: number; text: string; hint?: string };

type Props = { productIds: readonly string[]; bits: number; data?: number; packs: number; hasBoosterChoice?: boolean };

export function CareerLoot({ productIds, bits, data = 0, packs, hasBoosterChoice = false }: Props) {
  const { t, locale } = useTranslation();
  const [showPacks, setShowPacks] = useState(false);
  const title = t("career.loot.possiblePacks");
  const items: readonly Item[] = [
    { icon: "bits", count: bits, text: t("career.loot.bits", { count: bits.toLocaleString(locale) }) },
    { icon: "data", count: data, text: t("career.data", { count: data.toLocaleString(locale) }) },
    {
      icon: "booster",
      count: packs,
      text: packs === 1 ? t("career.loot.packsOne") : t("career.loot.packsMany", { count: packs }),
    },
    {
      icon: "gift",
      count: hasBoosterChoice ? careerEconomy.bossChoicePacks : 0,
      text: t("career.choice.loot", { count: careerEconomy.bossChoicePacks }),
      hint: t("career.choice.free"),
    },
  ];
  return (
    <>
      <ul className="career-loot">
        {items
          .filter(({ count }) => count > 0)
          .map(({ icon, count, text, hint }) => (
            <li key={icon}>
              {icon === "booster" && productIds.length ? (
                <button
                  type="button"
                  className="career-loot__packs"
                  aria-haspopup="dialog"
                  aria-label={`${text}. ${title} · ${productIds.map(getCareerProductName).join(", ")}`}
                  onClick={() => setShowPacks(true)}
                >
                  <CareerPackCovers productIds={productIds} size={30} />
                  {productIds.every((id) => id.length <= 6) ? (
                    <span className="career-loot__sets">
                      {productIds.map((id) => (
                        <span key={id}>{getCareerProductName(id)}</span>
                      ))}
                    </span>
                  ) : null}
                  <b>+{count}</b>
                  <HudIcon name="info" size={15} />
                </button>
              ) : (
                <>
                  <HudIcon name={icon} size={28} />
                  {hint ? (
                    <span className="career-loot__hint" aria-hidden="true">
                      {hint}
                    </span>
                  ) : null}
                  <b aria-hidden="true">+{count.toLocaleString(locale)}</b>
                  <span className="aegis-sr-only">{text}</span>
                </>
              )}
            </li>
          ))}
      </ul>
      {showPacks ? (
        <CareerDialog title={title} onClose={() => setShowPacks(false)}>
          <ul className="career-prize-packs">
            {productIds.map((id) => (
              <li key={id}>
                <CareerPackCovers productIds={[id]} size={126} />
                <strong>{getCareerProductName(id)}</strong>
              </li>
            ))}
          </ul>
        </CareerDialog>
      ) : null}
    </>
  );
}
