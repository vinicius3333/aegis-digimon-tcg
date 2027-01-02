import type { CareerFoe } from "@aegis/shared/career/CareerRegion";
import { CareerColorPips } from "@/career/portrait/CareerColorPips";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/shell/nameplate.css";

type Props = { id?: string; foe: CareerFoe; code: string };

export function CareerNameplate({ id, foe, code }: Props) {
  const { t } = useTranslation();
  return (
    <div className="career-nameplate">
      <p>
        {code}
        <CareerColorPips colors={foe.colors} />
        {foe.boss ? <strong>{t("career.foe.boss")}</strong> : null}
      </p>
      <h2 id={id}>{foe.name}</h2>
    </div>
  );
}
