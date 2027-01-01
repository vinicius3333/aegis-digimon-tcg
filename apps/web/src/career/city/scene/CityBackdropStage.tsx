import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getCityPlaces } from "@/career/city/places/getCityPlaces";
import type { CityGreeting } from "@/career/city/residents/CityGreeting";
import { CityResidentButtons } from "@/career/city/residents/CityResidentButtons";
import { cityResidentSpots } from "@/career/city/residents/cityResidentSpots";
import { listCityResidents } from "@/career/city/residents/listCityResidents";
import type { CityInset } from "@/career/city/scene/CityInset";
import { getCityBackdropInset } from "@/career/city/scene/getCityBackdropInset";
import { getCityBackdropPose } from "@/career/city/scene/getCityBackdropPose";
import { createTrailMotion } from "@/career/journey/trail/createTrailMotion";
import { TrailSceneTheme } from "@/career/journey/trail/TrailSceneTheme";
import { useTrailStageSize } from "@/career/journey/trail/useTrailStageSize";
import { motionPreference } from "@/design/motion/motionPreference";
import { createLazyComponent } from "@/net/createLazyComponent";

const TURN_MILLISECONDS = 600000;

const CityResidentScene = createLazyComponent({
  load: () => import("@/career/city/residents/CityResidentScene"),
  pick: (module) => module.CityResidentScene,
});

type Props = { victories: readonly string[]; inset?: CityInset; isDark: boolean };

export function CityBackdropStage({ victories, inset: givenInset, isDark }: Props) {
  const reducedMotion = motionPreference.useReduced();
  const [isLoading, setIsLoading] = useState(true);
  const [motion] = useState(() => createTrailMotion({ start: 0, target: 0 }));
  const [greeting, setGreeting] = useState<CityGreeting>();
  const [turn] = useState(() => Math.floor(Date.now() / TURN_MILLISECONDS));
  const residentElements = useRef(new Map<string, HTMLElement>());
  const root = useRef<HTMLDivElement>(null);
  const size = useTrailStageSize(root);
  const places = useMemo(() => getCityPlaces({ victories, next: undefined }), [victories]);
  const residents = useMemo(
    () => listCityResidents({ victories, limit: cityResidentSpots.length, turn }),
    [victories, turn],
  );
  const changeLoading = useCallback((isWaiting: boolean) => setIsLoading(isWaiting), []);
  const inset = givenInset ?? getCityBackdropInset(size);

  useEffect(() => {
    function wake() {
      motion.touchedAt = performance.now();
      motion.wake();
    }

    wake();
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", wake);
    return () => {
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
    };
  }, [motion]);

  return (
    <div ref={root} className="city-backdrop__stage" data-ready={!isLoading || undefined}>
      {size.width > 0 ? (
        <div className="city-backdrop__scene" aria-hidden="true">
          <Suspense fallback={null}>
            <CityResidentScene
              residents={residents}
              greeting={greeting}
              elements={residentElements}
              places={places}
              motion={motion}
              inset={inset}
              fixedPose={getCityBackdropPose({ ...size, inset })}
              theme={isDark ? TrailSceneTheme.DUSK : TrailSceneTheme.DAY}
              reducedMotion={reducedMotion}
              onLoadingChange={changeLoading}
            />
          </Suspense>
        </div>
      ) : null}
      {isLoading ? null : (
        <CityResidentButtons
          residents={residents}
          greeting={greeting}
          elements={residentElements}
          onGreet={setGreeting}
        />
      )}
    </div>
  );
}
