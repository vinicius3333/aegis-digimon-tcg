import { useCountUp } from "@/career/result/useCountUp";
import { HudIcon } from "@/career/shell/HudIcon";
import type { HudIconName } from "@/career/shell/HudIconName";
import { playSound } from "@/design/sound";

type Props = {
  icon: HudIconName;
  packIds?: readonly string[];
  title: string;
  count?: number;
  lockText?: string;
  onClick: () => void;
};

export function CareerHomeTile({ icon, packIds, title, count = 0, lockText, onClick }: Props) {
  const shownCount = useCountUp({ target: count, name: `tile-${icon}` });
  return (
    <button
      type="button"
      className="career-tile"
      data-locked={lockText ? true : undefined}
      onClick={() => {
        playSound("nav");
        onClick();
      }}
    >
      <HudIcon name={icon} packIds={packIds} size={34} />
      <strong>{title}</strong>
      {lockText ? (
        <span className="career-lock">
          <HudIcon name="lock" size={18} />
          <span className="aegis-sr-only">{lockText}</span>
        </span>
      ) : null}
      {count > 0 ? (
        <>
          <span className="career-count" aria-hidden="true">
            {shownCount}
          </span>
          <span className="aegis-sr-only">{count}</span>
        </>
      ) : null}
    </button>
  );
}
