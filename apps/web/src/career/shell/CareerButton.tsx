import type { ReactNode } from "react";
import { PadRole } from "@/career/gamepad/PadRole";
import { HudIcon } from "@/career/shell/HudIcon";
import type { HudIconName } from "@/career/shell/HudIconName";
import { playSound } from "@/design/sound";

type Props = {
  children: ReactNode;
  icon?: HudIconName;
  packIds?: readonly string[];
  value?: ReactNode;
  count?: number;
  label?: string;
  isMain?: boolean;
  isPadStart?: boolean;
  padRole?: PadRole;
  isCurrent?: boolean;
  hasPopup?: boolean;
  disabled?: boolean;
  onClick: () => void;
};

export function CareerButton({
  children,
  icon,
  packIds,
  value,
  count,
  label,
  isMain,
  isPadStart,
  padRole,
  isCurrent,
  hasPopup,
  disabled,
  onClick,
}: Props) {
  return (
    <button
      type="button"
      className="career-button"
      data-main={isMain || undefined}
      data-pad={isPadStart ? PadRole.START.value : padRole}
      aria-label={label}
      aria-current={isCurrent || undefined}
      aria-haspopup={hasPopup ? "dialog" : undefined}
      disabled={disabled}
      onClick={() => {
        playSound(isMain ? "confirm" : "nav");
        onClick();
      }}
    >
      {icon ? <HudIcon name={icon} packIds={packIds} /> : null}
      <span className="career-button__label">{children}</span>
      {value === undefined ? null : <span className="career-button__value">{value}</span>}
      {count ? <span className="career-count">{count}</span> : null}
    </button>
  );
}
