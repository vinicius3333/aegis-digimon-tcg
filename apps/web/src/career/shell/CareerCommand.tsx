import type { ReactNode } from "react";
import { HudIcon } from "@/career/shell/HudIcon";
import { playSound } from "@/design/sound";

type Props = {
  children: ReactNode;
  value?: ReactNode;
  label?: string;
  isCurrent?: boolean;
  isOn?: boolean;
  opensView?: boolean;
  disabled?: boolean;
  onClick: () => void;
};

export function CareerCommand({ children, value, label, isCurrent, isOn, opensView, disabled, onClick }: Props) {
  return (
    <button
      type="button"
      className="career-command"
      role={isOn === undefined ? undefined : "switch"}
      aria-checked={isOn}
      aria-current={isCurrent || undefined}
      aria-label={label}
      disabled={disabled}
      onClick={() => {
        playSound("nav");
        onClick();
      }}
    >
      <span className="career-command__label">{children}</span>
      {value === undefined && isOn === undefined && !opensView ? null : (
        <span className="career-command__value">
          {value}
          {isOn === undefined ? null : <i className="career-command__switch" data-on={isOn || undefined} />}
          {opensView ? <HudIcon name="next" size={18} /> : null}
        </span>
      )}
    </button>
  );
}
