import { HudIcon } from "@/career/shell/HudIcon";
import type { HudIconName } from "@/career/shell/HudIconName";

type Props = { icon: HudIconName; packIds?: readonly string[]; value?: string | number; label: string; size?: number };

export function HudAmount({ icon, packIds, value, label, size }: Props) {
  return (
    <span className="career-amount">
      <HudIcon name={icon} packIds={packIds} size={size} />
      {value === undefined ? null : <span aria-hidden="true">{value}</span>}
      <span className="aegis-sr-only">{label}</span>
    </span>
  );
}
