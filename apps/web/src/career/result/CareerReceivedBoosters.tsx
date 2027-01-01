import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { findBoosterProduct } from "@aegis/shared/packOpening/findBoosterProduct";
import { useEffect, useRef, type CSSProperties } from "react";
import { getCareerProductName } from "@/career/getCareerProductName";
import { CareerButton } from "@/career/shell/CareerButton";
import { moveMenuFocus } from "@/career/shell/moveMenuFocus";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { productId: string; busy: boolean; onOpen: () => void; onLater: () => void };

export function CareerReceivedBoosters({ productId, busy, onOpen, onLater }: Props) {
  const { t } = useTranslation();
  const commands = useRef<HTMLDivElement>(null);
  const count = careerEconomy.bossChoicePacks;
  const coverUrl = findBoosterProduct(productId)?.coverUrl;

  useEffect(() => commands.current?.querySelector("button")?.focus({ preventScroll: true }), []);

  return (
    <div className="career-received">
      <span className="career-received__pile" aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <img
            key={index}
            src={coverUrl}
            alt=""
            draggable={false}
            style={{ "--place": index - (count - 1) / 2, "--order": index } as CSSProperties}
          />
        ))}
      </span>
      <strong role="status">{t("career.choice.amount", { count, set: getCareerProductName(productId) })}</strong>
      <div ref={commands} className="career-received__commands" onKeyDown={moveMenuFocus}>
        <CareerButton isMain disabled={busy} onClick={onOpen}>
          {t("career.choice.openNow")}
        </CareerButton>
        <CareerButton onClick={onLater}>{t("career.choice.later")}</CareerButton>
      </div>
    </div>
  );
}
