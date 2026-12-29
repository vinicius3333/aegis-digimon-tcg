import { HudIcon } from "@/career/shell/HudIcon";

type Props = { isDone: boolean; size?: number };

export function CareerBonusStar({ isDone, size = 24 }: Props) {
  return <HudIcon name={isDone ? "goal" : "goal-empty"} size={size} />;
}
