import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { useId } from "react";
import { CareerStarterBox } from "@/career/start/CareerStarterBox";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { value: CareerStarter; onChange: (starter: CareerStarter) => void };

export function CareerStarterCards({ value, onChange }: Props) {
  const { t } = useTranslation();
  const name = useId();
  return (
    <fieldset className="career-starter-cards">
      <legend className="aegis-sr-only">{t("career.league.pickStarter")}</legend>
      {Object.values(CareerStarter).map((starter) => (
        <label key={starter.value}>
          <input
            type="radio"
            name={name}
            value={starter.value}
            checked={starter.value === value}
            onChange={() => {
              playSound("nav");
              onChange(starter.value);
            }}
          />
          <CareerStarterBox product={starter} />
          <span>{starter.deckName}</span>
        </label>
      ))}
    </fieldset>
  );
}
