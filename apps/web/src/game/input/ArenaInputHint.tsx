import type { ReactNode } from "react";
import "@/game/input/arenaInput.css";

type GlyphShape = "face" | "pad";

type Props = {
  glyph: string;
  shape?: GlyphShape;
  button?: string;
  secondary?: boolean;
  children: ReactNode;
};

export function ArenaInputHint({ glyph, shape, button, secondary, children }: Props) {
  return (
    <span className="arena-input-hint" data-secondary={secondary || undefined}>
      <kbd className="arena-input-glyph" data-shape={shape} data-button={button}>
        {glyph}
      </kbd>
      {children}
    </span>
  );
}
