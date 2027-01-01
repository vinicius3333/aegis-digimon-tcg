import type { Perk } from "@aegis/shared/roguelike/Perk";
import type { ReactNode } from "react";
import { HudIcon } from "@/career/shell/HudIcon";
import { usePerkWords } from "@/game/perks/usePerkWords";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/roguelike/roguelike.css";

type Props = { perks: readonly Perk[]; children?: ReactNode };

export function RoguelikePerkRow({ perks, children }: Props) {
  const { t } = useTranslation();
  const getPerkWords = usePerkWords();
  return (
    <section className="career-window arena-held">
      <h3>{t("roguelike.perks.label")}</h3>
      <ul>
        {perks.map((perk) => {
          const { name, short } = getPerkWords(perk);
          return (
            <li key={perk}>
              <HudIcon name={`perk-${perk}`} size={36} />
              <span>
                <b>{name}</b>
                <small>{short}</small>
              </span>
            </li>
          );
        })}
      </ul>
      {children}
    </section>
  );
}
