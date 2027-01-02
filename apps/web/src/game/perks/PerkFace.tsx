import type { Perk } from "@aegis/shared/roguelike/Perk";
import { PerkArt } from "@/game/perks/PerkArt";
import { usePerkWords } from "@/game/perks/usePerkWords";
import "@/game/perks/perks.css";

type Props = { perk: Perk };

export function PerkFace({ perk }: Props) {
  const { name, text, keywords } = usePerkWords()(perk);
  return (
    <span className="perk-face">
      <PerkArt perk={perk} />
      <strong>{name}</strong>
      <span className="perk-face__effect">
        {keywords.map((keyword) => (
          <b key={keyword}>{keyword}</b>
        ))}
        <span>{text}</span>
      </span>
    </span>
  );
}
