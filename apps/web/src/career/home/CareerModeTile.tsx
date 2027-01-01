import { getThemedStillPath } from "@/career/getThemedStillPath";
import { CareerCharm } from "@/career/portrait/CareerCharm";
import { useDarkMode } from "@/design/darkMode";
import { playSound } from "@/design/sound";

type Props = {
  still: string;
  title: string;
  action?: string;
  note?: string;
  rivalName?: string;
  count?: number;
  onClick: () => void;
};

export function CareerModeTile({ still, title, action, note, rivalName, count, onClick }: Props) {
  const isDark = useDarkMode();
  return (
    <button
      type="button"
      className="career-mode"
      data-pad={action ? "start" : undefined}
      data-hero={action ? true : undefined}
      onClick={() => {
        playSound(action ? "confirm" : "nav");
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
          {note ? <em>{note}</em> : null}
        </span>
        {action ? <span className="career-mode__action">{action}</span> : null}
      </span>
      {count ? <span className="career-count">{count}</span> : null}
    </button>
  );
}
