import type { CSSProperties } from "react";
import type { CareerFoe } from "@aegis/shared/career/CareerRegion";
import { COLORS, colorKey } from "@/design/theme";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { colors: CareerFoe["colors"] };

export function CareerColorPips({ colors }: Props) {
  const { t } = useTranslation();
  return (
    <span className="career-pips" role="img" aria-label={colors.map((color) => t(`game.color.${color}`)).join(", ")}>
      {colors.map((color) => (
        <i key={color} style={{ "--card-color": COLORS[colorKey(color)].base } as CSSProperties} />
      ))}
    </span>
  );
}
