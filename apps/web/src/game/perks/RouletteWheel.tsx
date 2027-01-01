import { RouletteBonus } from "@aegis/shared/roguelike/RouletteBonus";
import type { CSSProperties } from "react";
import { rouletteSymbols } from "@/game/perks/symbols/rouletteSymbols";
import "@/game/perks/symbols/perkSymbol.css";

const bonuses = Object.values(RouletteBonus).map(({ value }) => value);

type Props = { bonus: RouletteBonus };

export function RouletteWheel({ bonus }: Props) {
  const turn = 360 / bonuses.length;
  return (
    <span
      className="roulette-wheel"
      style={{ "--wheel-stop": `${-turn * bonuses.indexOf(bonus)}deg` } as CSSProperties}
      aria-hidden="true"
    >
      <span>
        {bonuses.map((value, index) => (
          <svg key={value} className="perk-symbol" viewBox="0 0 64 64" style={{ rotate: `${turn * index}deg` }}>
            {rouletteSymbols[value]}
          </svg>
        ))}
      </span>
    </span>
  );
}
