import { ArenaInputCommand } from "@/game/input/ArenaInputCommand";
import { getInputTargetBox } from "@/game/input/getInputTargetBox";

const SIDE_GAP_WEIGHT = 2;
const SIDE_CENTER_WEIGHT = 0.25;
const FORWARD_CENTER_WEIGHT = 0.1;
const OTHER_LANE_PENALTY = 80;
const FARTHEST_ROW = 160;
const SHARED_ROW = 0.5;
const SHARED_LANE = 0.3;

type Params = {
  current: HTMLElement;
  candidates: readonly HTMLElement[];
  command: ArenaInputCommand;
  getBox?: (element: HTMLElement) => DOMRect;
};

type Span = { start: number; end: number };

function getGap(first: Span, second: Span) {
  return Math.max(0, second.start - first.end, first.start - second.end);
}

function getSharedPart(first: Span, second: Span) {
  const shared = Math.min(first.end, second.end) - Math.max(first.start, second.start);
  return shared / Math.max(1, Math.min(first.end - first.start, second.end - second.start));
}

function getCenter({ start, end }: Span) {
  return (start + end) / 2;
}

export function findDirectionalTarget({
  current,
  candidates,
  command,
  getBox = getInputTargetBox,
}: Params): HTMLElement | undefined {
  const isHorizontal = command === ArenaInputCommand.LEFT.value || command === ArenaInputCommand.RIGHT.value;
  const sign = command === ArenaInputCommand.LEFT.value || command === ArenaInputCommand.UP.value ? -1 : 1;

  function getSpans(element: HTMLElement) {
    const { left, top, width, height } = getBox(element);
    const across = { start: left, end: left + width };
    const down = { start: top, end: top + height };
    return isHorizontal ? { forward: across, side: down } : { forward: down, side: across };
  }

  const origin = getSpans(current);
  let best: { element: HTMLElement; score: number } | undefined;
  let bestInRow: typeof best;
  for (const element of candidates) {
    const spans = getSpans(element);
    const advance = (getCenter(spans.forward) - getCenter(origin.forward)) * sign;
    const isInLane = getSharedPart(origin.side, spans.side) >= SHARED_LANE;
    const isBeside = !isInLane && getSharedPart(origin.forward, spans.forward) > SHARED_ROW;
    if (element === current || advance <= 1 || isBeside) {
      continue;
    }
    const forwardGap = getGap(origin.forward, spans.forward);
    const sideGap = getGap(origin.side, spans.side);
    if (isHorizontal && sideGap > Math.max(FARTHEST_ROW, forwardGap * 2)) {
      continue;
    }
    const score =
      forwardGap +
      (sideGap > 0 ? OTHER_LANE_PENALTY + sideGap * SIDE_GAP_WEIGHT : 0) +
      Math.abs(getCenter(spans.side) - getCenter(origin.side)) * SIDE_CENTER_WEIGHT +
      advance * FORWARD_CENTER_WEIGHT;
    if (!best || score < best.score) {
      best = { element, score };
    }
    if (isHorizontal && isInLane && (!bestInRow || score < bestInRow.score)) {
      bestInRow = { element, score };
    }
  }
  return (bestInRow ?? best)?.element;
}
