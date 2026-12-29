import { getThemedStillPath } from "@/career/getThemedStillPath";
import { CareerCharm } from "@/career/portrait/CareerCharm";
import { HudIcon } from "@/career/shell/HudIcon";
import { useDarkMode } from "@/design/darkMode";
import { playSound } from "@/design/sound";

type Props = {
  picture: "journey" | "league" | "arena";
  still: string;
  title: string;
  action?: string;
  rivalName?: string;
  lockText?: string;
  lockProgress?: string;
  count?: number;
  onClick: () => void;
};

export function CareerModeTile({
  picture,
  still,
  title,
  action,
  rivalName,
  lockText,
  lockProgress,
  count,
  onClick,
}: Props) {
  const isDark = useDarkMode();
  return (
    <button
      type="button"
      className="career-mode"
      data-picture={picture}
      data-locked={lockText ? true : undefined}
      onClick={() => {
        playSound("nav");
        onClick();
      }}
    >
      <span className="career-mode__face">
        <span className="career-mode__picture" aria-hidden="true">
          <img data-still src={getThemedStillPath({ path: still, isDark })} alt="" draggable={false} />
          {rivalName ? <CareerCharm name={rivalName} /> : null}
        </span>
        <span className="career-mode__caption">
          <strong>{title}</strong>
          {action || lockText ? null : <HudIcon name="next" size={18} />}
        </span>
        {action ? <span className="career-mode__action">{action}</span> : null}
      </span>
      {lockText ? (
        <span className="career-lock">
          <HudIcon name="lock" size={20} />
          {lockProgress ? <b aria-hidden="true">{lockProgress}</b> : null}
          <span className="aegis-sr-only">{lockText}</span>
        </span>
      ) : null}
      {count ? <span className="career-count">{count}</span> : null}
    </button>
  );
}
