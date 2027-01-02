import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import { cardSleeveById } from "@/design/sleeve";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { lives: number; lostLife?: boolean };

export function RoguelikeLives({ lives, lostLife = false }: Props) {
  const { t } = useTranslation();
  const { hearts: total } = roguelikeRules;
  const sleeve = cardSleeveById("digimon-standard");
  return (
    <span className="arena-lives" role="img" aria-label={t("roguelike.track.lives", { lives, total })}>
      <b>{t("roguelike.lives")}</b>
      {Array.from({ length: total }, (_, index) => (
        <i
          key={index}
          data-lost={index >= lives || undefined}
          data-changed={(lostLife && index === lives) || undefined}
          style={{ backgroundImage: `url(${sleeve.src})` }}
        />
      ))}
    </span>
  );
}
