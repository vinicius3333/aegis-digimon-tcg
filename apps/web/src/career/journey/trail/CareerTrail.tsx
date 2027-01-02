import { isCareerRegionOpen } from "@aegis/shared/career/isCareerRegionOpen";
import { Suspense, useCallback, useMemo, useRef, useState, type CSSProperties } from "react";
import { findNextCareerFoe } from "@/career/findNextCareerFoe";
import { CareerRegionPanel } from "@/career/journey/CareerRegionPanel";
import { careerTrailLayout } from "@/career/journey/trail/careerTrailLayout";
import { CareerTrailStops } from "@/career/journey/trail/CareerTrailStops";
import { createTrailMotion } from "@/career/journey/trail/createTrailMotion";
import { getTrailPixelSize } from "@/career/journey/trail/getTrailPixelSize";
import { getTrailStopState } from "@/career/journey/trail/getTrailStopState";
import type { TrailRegionSpan } from "@/career/journey/trail/TrailLayout";
import { trailMoods } from "@/career/journey/trail/trailMoods";
import { TrailSceneTheme } from "@/career/journey/trail/TrailSceneTheme";
import { TrailStopState } from "@/career/journey/trail/TrailStopState";
import { useTrailStageSize } from "@/career/journey/trail/useTrailStageSize";
import { useTrailTravel } from "@/career/journey/trail/useTrailTravel";
import { useDarkMode } from "@/design/darkMode";
import { motionPreference } from "@/design/motion/motionPreference";
import { useTranslation } from "@/i18n/useTranslation";
import { createLazyComponent } from "@/net/createLazyComponent";
import "@/career/journey/trail/trail.css";

const ARRIVAL_STOPS = 1.4;

const CareerTrailScene = createLazyComponent({
  load: () => import("@/career/journey/trail/scene/CareerTrailScene"),
  pick: (module) => module.CareerTrailScene,
});

type Props = {
  victories: readonly string[];
  goals: readonly string[];
  regionId: string | undefined;
  onSelectRegion: (regionId: string) => void;
  onSelectFoe: (foeId: string) => void;
};

export function CareerTrail({ victories, goals, regionId, onSelectRegion, onSelectFoe }: Props) {
  const { t } = useTranslation();
  const layout = careerTrailLayout;
  const lastIndex = layout.stops.length - 1;
  const isDark = useDarkMode();
  const reducedMotion = motionPreference.useReduced();
  const theme = isDark ? TrailSceneTheme.DUSK : TrailSceneTheme.DAY;
  const next = findNextCareerFoe({ victories });
  const states = useMemo(
    () => layout.stops.map((stop) => getTrailStopState({ foeId: stop.foe.id, victories, currentFoeId: next?.foe.id })),
    [layout, victories, next?.foe.id],
  );
  const nextIndex = layout.stops.find((stop) => stop.foe.id === next?.foe.id)?.index ?? lastIndex;
  const startSpan = layout.regions.find((entry) => entry.region.id === regionId);
  const homeIndex = startSpan ? getRegionStop(startSpan) : nextIndex;
  const [selectedIndex, setSelectedIndex] = useState(homeIndex);
  const [isReady, setIsReady] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const stage = useRef<HTMLDivElement>(null);
  const stopElements = useRef(new Map<number, HTMLElement>());
  const [motion] = useState(() => {
    const arrival = homeIndex >= ARRIVAL_STOPS ? homeIndex - ARRIVAL_STOPS : homeIndex + ARRIVAL_STOPS;
    return createTrailMotion({ start: reducedMotion ? homeIndex : arrival, target: homeIndex });
  });
  const size = useTrailStageSize(stage);
  const pixelSize = getTrailPixelSize({ width: size.width, devicePixelRatio: window.devicePixelRatio });
  const { handlers, travelTo } = useTrailTravel({ stage, motion, lastIndex, onFocusChange: setSelectedIndex });
  const changeLoading = useCallback((isWaiting: boolean) => {
    setIsLoading(isWaiting);
    setIsReady((wasReady) => wasReady || !isWaiting);
  }, []);

  const { region, foe } = layout.stops[selectedIndex]!;
  const mood = trailMoods[theme.value][region.id]!;
  const mistFrom =
    layout.regions.find((entry) => !isCareerRegionOpen({ region: entry.region, victories }))?.start ??
    Number.POSITIVE_INFINITY;

  function getRegionStop({ firstStop, lastStop }: TrailRegionSpan): number {
    if (nextIndex >= firstStop && nextIndex <= lastStop) {
      return nextIndex;
    }
    const own = layout.stops.slice(firstStop, lastStop + 1);
    return own.find((entry) => states[entry.index] !== TrailStopState.BEATEN.value)?.index ?? firstStop;
  }

  const canvasBox = {
    width: Math.ceil(size.width / pixelSize) * pixelSize,
    height: Math.ceil(size.height / pixelSize) * pixelSize,
  };

  return (
    <section
      className="career-trail"
      data-theme={theme.value}
      data-ready={isReady || undefined}
      data-loading={isLoading || undefined}
      aria-label={t("career.tab.journey")}
      style={{ "--trail-sky": mood.skyTop, "--trail-haze": mood.skyHorizon } as CSSProperties}
    >
      <div ref={stage} className="career-trail__stage" {...handlers}>
        {size.width > 0 ? (
          <div className="career-trail__scene" style={canvasBox}>
            <Suspense fallback={null}>
              <CareerTrailScene
                layout={layout}
                motion={motion}
                states={states}
                selectedIndex={selectedIndex}
                mistFrom={mistFrom}
                theme={theme}
                reducedMotion={reducedMotion}
                pixelSize={pixelSize}
                stopElements={stopElements}
                onLoadingChange={changeLoading}
              />
            </Suspense>
          </div>
        ) : null}
        <CareerTrailStops
          layout={layout}
          states={states}
          victories={victories}
          goals={goals}
          selectedIndex={selectedIndex}
          stopElements={stopElements}
          onFocusStop={travelTo}
          onOpen={onSelectFoe}
        />
        {isLoading ? (
          <p className="career-loading" role="status">
            <span>{t("common.loading")}</span>
          </p>
        ) : null}
      </div>
      <div className="career-dock">
        <CareerRegionPanel
          region={region}
          victories={victories}
          goals={goals}
          currentFoeId={next?.foe.id}
          selectedFoeId={foe.id}
          onSelectRegion={({ id }) => {
            const span = layout.regions.find((entry) => entry.region.id === id);
            if (span) {
              travelTo(getRegionStop(span));
            } else {
              onSelectRegion(id);
            }
          }}
          onSelectFoe={(id) => travelTo(layout.stops.findIndex((stop) => stop.foe.id === id))}
          onOpenFoe={onSelectFoe}
        />
      </div>
    </section>
  );
}
