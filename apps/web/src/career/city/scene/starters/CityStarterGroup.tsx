import { Suspense, useCallback, useId, useMemo, useRef, useState, type ReactNode } from "react";
import type { CityInset } from "@/career/city/scene/CityInset";
import type { CityStarter } from "@/career/city/scene/starters/CityStarter";
import { createTrailMotion } from "@/career/journey/trail/createTrailMotion";
import { TrailSceneTheme } from "@/career/journey/trail/TrailSceneTheme";
import { useTrailStageSize } from "@/career/journey/trail/useTrailStageSize";
import { ClientErrorBoundary } from "@/clientErrors/ClientErrorBoundary";
import { useDarkMode } from "@/design/darkMode";
import { motionPreference } from "@/design/motion/motionPreference";
import { isWebGlAvailable } from "@/game/arena3d/isWebGlAvailable";
import { createLazyComponent } from "@/net/createLazyComponent";
import "@/career/city/scene/starters/cityStarterGroup.css";

const CityStarterScene = createLazyComponent({
  load: () => import("@/career/city/scene/starters/CityStarterScene"),
  pick: (module) => module.CityStarterScene,
});

type Props = {
  starters: readonly CityStarter[];
  focused: string;
  onFocus: (id: string) => void;
  legend: string;
  fallback: ReactNode;
  inset?: CityInset;
};

function CityStarterStage({ starters, focused, onFocus, legend, inset }: Omit<Props, "fallback">) {
  const name = useId();
  const theme = useDarkMode() ? TrailSceneTheme.DUSK : TrailSceneTheme.DAY;
  const reducedMotion = motionPreference.useReduced();
  const [isReady, setIsReady] = useState(false);
  const [motion] = useState(() => createTrailMotion({ start: 0, target: 0 }));
  const root = useRef<HTMLFieldSetElement>(null);
  const standElements = useRef(new Map<string, HTMLElement>());
  const size = useTrailStageSize(root);
  const markReady = useCallback(() => setIsReady(true), []);

  return (
    <fieldset ref={root} className="city-starters" data-ready={isReady || undefined}>
      <legend className="aegis-sr-only">{legend}</legend>
      {size.width > 0 ? (
        <div className="city-starters__scene">
          <Suspense fallback={null}>
            <CityStarterScene
              starters={starters}
              focused={focused}
              motion={motion}
              inset={inset}
              theme={theme}
              reducedMotion={reducedMotion}
              standElements={standElements}
              onReady={markReady}
            />
          </Suspense>
        </div>
      ) : null}
      {starters.map((starter) => (
        <label
          key={starter.id}
          className="city-starters__stand"
          ref={(element) => {
            if (element) {
              standElements.current.set(starter.id, element);
            } else {
              standElements.current.delete(starter.id);
            }
          }}
        >
          <input
            type="radio"
            name={name}
            value={starter.id}
            aria-label={starter.name}
            checked={starter.id === focused}
            onChange={() => onFocus(starter.id)}
          />
        </label>
      ))}
    </fieldset>
  );
}

export function CityStarterGroup({ fallback, ...stage }: Props) {
  const canShowStage = useMemo(isWebGlAvailable, []);
  return canShowStage ? (
    <ClientErrorBoundary fallback={fallback}>
      <CityStarterStage {...stage} />
    </ClientErrorBoundary>
  ) : (
    fallback
  );
}
