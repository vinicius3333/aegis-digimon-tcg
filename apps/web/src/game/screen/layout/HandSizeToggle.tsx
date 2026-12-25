import type { RefObject } from "react";
import { Icons } from "@/design/icons";
import { useDismissOnOutsidePress } from "@/game/chat/useDismissOnOutsidePress";
import { useTranslation } from "@/i18n";

export type HandSizeControl = { expanded: boolean; onToggle: () => void; onDismiss: () => void };

type Props = HandSizeControl & { dockRef: RefObject<HTMLElement | null> };

export function HandSizeToggle({ expanded, onToggle, onDismiss, dockRef }: Props) {
  const { t } = useTranslation();
  useDismissOnOutsidePress(dockRef, null, onDismiss);
  const label = t(expanded ? "game.handSize.shrink" : "game.handSize.enlarge");
  return (
    <button
      type="button"
      className="game-hand-size"
      aria-label={label}
      title={label}
      aria-expanded={expanded}
      onClick={onToggle}
    >
      {expanded ? <Icons.ChevronDown size={16} aria-hidden="true" /> : <Icons.Maximize size={16} aria-hidden="true" />}
    </button>
  );
}
