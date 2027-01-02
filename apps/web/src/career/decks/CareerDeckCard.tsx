import type { CSSProperties, ReactNode } from "react";
import { CareerCardFace } from "@/career/CareerCardFace";
import { playSound } from "@/design/sound";
import { COLORS, type ColorName } from "@/design/theme";

type Props = {
  cardId: string | undefined;
  artId?: string;
  name: string;
  color: ColorName;
  chips: ReactNode;
  children?: ReactNode;
  onOpen: () => void;
};

export function CareerDeckCard({ cardId = "", artId, name, color, chips, children, onOpen }: Props) {
  return (
    <button
      type="button"
      className="career-deck-card"
      style={{ "--deck-color": COLORS[color].base } as CSSProperties}
      onClick={() => {
        playSound("nav");
        onOpen();
      }}
    >
      <CareerCardFace cardId={cardId} artId={artId} decorative />
      <span className="career-deck-card__copy">
        <strong>{name}</strong>
        <span className="career-deck-card__chips">{chips}</span>
      </span>
      {children}
    </button>
  );
}
