import type { KeyboardEvent, RefObject } from "react";
import { getCareerFoeStatusText } from "@/career/journey/getCareerFoeStatusText";
import type { TrailLayout } from "@/career/journey/trail/TrailLayout";
import { TrailStopState } from "@/career/journey/trail/TrailStopState";
import { useTranslation } from "@/i18n/useTranslation";

const FORWARD_KEYS = ["ArrowUp", "ArrowRight"];
const BACKWARD_KEYS = ["ArrowDown", "ArrowLeft"];

type Props = {
  layout: TrailLayout;
  states: readonly TrailStopState[];
  victories: readonly string[];
  goals: readonly string[];
  selectedIndex: number;
  stopElements: RefObject<Map<number, HTMLElement>>;
  onFocusStop: (index: number) => void;
  onOpen: (foeId: string) => void;
};

function getKeyTarget(key: string, index: number, lastIndex: number): number | undefined {
  if (FORWARD_KEYS.includes(key)) {
    return Math.min(lastIndex, index + 1);
  }
  if (BACKWARD_KEYS.includes(key)) {
    return Math.max(0, index - 1);
  }
  if (key === "Home") {
    return 0;
  }
  return key === "End" ? lastIndex : undefined;
}

export function CareerTrailStops({
  layout,
  states,
  victories,
  goals,
  selectedIndex,
  stopElements,
  onFocusStop,
  onOpen,
}: Props) {
  const { t } = useTranslation();

  function handleKeyDown(event: KeyboardEvent<HTMLOListElement>) {
    const target = getKeyTarget(event.key, selectedIndex, layout.stops.length - 1);
    if (target === undefined) {
      return;
    }
    event.preventDefault();
    onFocusStop(target);
    stopElements.current?.get(target)?.focus({ preventScroll: true });
  }

  return (
    <ol className="career-trail__stops" data-pad="skip" aria-label={t("career.trail.stops")} onKeyDown={handleKeyDown}>
      {layout.stops.map((stop) => {
        const state = states[stop.index] ?? TrailStopState.LOCKED.value;
        return (
          <li key={stop.foe.id}>
            <button
              type="button"
              ref={(element) => {
                if (element) {
                  stopElements.current?.set(stop.index, element);
                } else {
                  stopElements.current?.delete(stop.index);
                }
              }}
              className="career-trail__stop"
              data-state={state}
              data-boss={stop.foe.boss || undefined}
              aria-label={`${stop.foe.name}. ${getCareerFoeStatusText({ foe: stop.foe, state, victories, goals, t })}`}
              aria-current={stop.index === selectedIndex ? "true" : undefined}
              tabIndex={stop.index === selectedIndex ? 0 : -1}
              onClick={() => onOpen(stop.foe.id)}
              onFocus={() => onFocusStop(stop.index)}
            >
              <span className="career-trail__card" />
            </button>
          </li>
        );
      })}
    </ol>
  );
}
