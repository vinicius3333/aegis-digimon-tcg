import { findPerk } from "@aegis/shared/roguelike/findPerk";
import { CareerPackCovers } from "@/career/shell/CareerPackCovers";
import { cardSleeveById } from "@/design/sleeve";
import { hudGlyphs } from "@/career/shell/hudGlyphs";
import type { HudIconName } from "@/career/shell/HudIconName";
import { PerkTile } from "@/game/perks/PerkTile";

const perkPrefix = "perk-";

type Props = { name: HudIconName; size?: number; packIds?: readonly string[] };

export function HudIcon({ name, size = 24, packIds }: Props) {
  if (name === "booster" && packIds?.length) {
    return <CareerPackCovers productIds={packIds} size={size} />;
  }
  const perk = name.startsWith(perkPrefix) ? findPerk(name.slice(perkPrefix.length)) : undefined;
  if (perk) {
    return <PerkTile perk={perk.value} size={size} />;
  }
  if (name === "card" || name === "decks") {
    const sleeve = cardSleeveById("digimon-standard");
    return (
      <span className="career-hud-icon career-sleeve-icon" style={{ width: size, height: size }} aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <img key={index} src={sleeve.src} alt="" draggable={false} />
        ))}
      </span>
    );
  }
  if (name in hudGlyphs) {
    return (
      <svg className="career-hud-icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <path d={hudGlyphs[name as keyof typeof hudGlyphs]} />
      </svg>
    );
  }
  return (
    <img
      className="career-hud-icon"
      src={`/career-hud/icons/${name}.webp`}
      alt=""
      width={size}
      height={size}
      draggable={false}
    />
  );
}
