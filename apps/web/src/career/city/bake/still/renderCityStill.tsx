import { createRoot } from "react-dom/client";
import type { PerspectiveCamera } from "three";
import { careerRegions } from "@aegis/shared/career/careerRegions";
import { buildTrophyCloud } from "@/career/city/bake/still/buildTrophyCloud";
import type { CityStillFraming } from "@/career/city/bake/still/CityStillFraming";
import { cityStillViews } from "@/career/city/bake/still/cityStillViews";
import { getCityCloseUpPose } from "@/career/city/bake/still/getCityCloseUpPose";
import { StillCutter } from "@/career/city/bake/still/StillCutter";
import type { StillShot } from "@/career/city/bake/still/StillShot";
import { trophyModel } from "@/career/city/bake/still/trophyModel";
import type { CityLot } from "@/career/city/places/CityLot";
import { CityLotId } from "@/career/city/places/CityLotId";
import { cityLots } from "@/career/city/places/cityLots";
import type { CityPlace } from "@/career/city/places/CityPlace";
import { getCityPlaces } from "@/career/city/places/getCityPlaces";
import { getFoeLotId } from "@/career/city/places/getFoeLotId";
import { CareerCityScene } from "@/career/city/scene/CareerCityScene";
import { cityLampLooks } from "@/career/city/scene/cityLampLooks";
import { cityMoods } from "@/career/city/scene/cityMoods";
import { readCityView } from "@/career/city/scene/readCityView";
import { cityStages } from "@/career/city/stills/cityStages";
import { findNextCareerFoe } from "@/career/findNextCareerFoe";
import { createTrailMotion } from "@/career/journey/trail/createTrailMotion";
import { StillLens } from "@/career/journey/trail/bake/still/StillLens";
import type { TrailStillKind } from "@/career/journey/trail/bake/still/TrailStillKind";
import { TrailKitSplats } from "@/career/journey/trail/scene/TrailKitSplats";
import type { TrailMood } from "@/career/journey/trail/TrailMood";
import type { PixelView } from "@/career/journey/trail/scene/PixelView";
import type { TrailSceneThemeEntry } from "@/career/journey/trail/TrailSceneTheme";

const HOME_CARD_INSET = { top: 30, right: 40, bottom: 190, left: 40 };
const SHOP_REGIONS = 2;
const RING_FLOOR = 0.14;

const everyone = careerRegions.flatMap((region) => region.foes.map((foe) => foe.id));

type Params = {
  container: HTMLElement;
  name: string;
  kind: TrailStillKind;
  theme?: TrailSceneThemeEntry;
  views?: CityStillFraming;
};

type ShowStillShot = (shot: StillShot) => void;

function keepMood(mood: TrailMood): TrailMood {
  return mood;
}

function readPlainSky(camera: PerspectiveCamera): PixelView {
  return { ...readCityView(camera), peak: 0 };
}

function getStagePlaces(count: number): CityPlace[] {
  const victories = everyone.slice(0, count);
  return getCityPlaces({ victories, next: findNextCareerFoe({ victories }) });
}

function getCloseUpPlaces(subject: CityLot): CityPlace[] {
  const lastRegion = careerRegions
    .map(({ foes }) => foes.some((foe) => getFoeLotId({ foeId: foe.id }) === subject.id))
    .lastIndexOf(true);
  const victories = careerRegions
    .slice(0, lastRegion < 0 ? SHOP_REGIONS : lastRegion + 1)
    .flatMap(({ foes }) => foes.map((foe) => foe.id));
  return getCityPlaces({ victories, next: undefined }).map((place) => {
    if (
      place.lot.id !== subject.id &&
      place.lot.id !== CityLotId.SHOP.value &&
      place.lot.building[1] > subject.building[1]
    ) {
      return { lot: place.lot, residents: [] };
    }
    return place;
  });
}

export function renderCityStill({
  container,
  name,
  kind,
  theme: onlyTheme,
  views = cityStillViews[name],
}: Params): ShowStillShot {
  const view = views?.[kind];
  const stage = cityStages.find((entry) => entry.name === name);
  const lot = cityLots.find(({ id }) => id === (views?.lot ?? name));
  const places = lot ? getCloseUpPlaces(lot) : getStagePlaces(stage?.victories ?? 0);
  const motion = createTrailMotion({ start: 0, target: 0 });
  const fixedPose = lot && getCityCloseUpPose({ lot, shape: container.clientWidth / container.clientHeight });
  const trophy = lot && views?.hasTrophy ? buildTrophyCloud() : undefined;
  const root = createRoot(container);

  function show({ theme, shot }: { theme: TrailSceneThemeEntry; shot?: StillShot }) {
    const mood = (shot?.changeMood ?? keepMood)(cityMoods[theme.value]);
    root.render(
      <CareerCityScene
        places={places}
        motion={motion}
        inset={HOME_CARD_INSET}
        fixedPose={fixedPose}
        theme={theme}
        mood={mood}
        readView={shot?.isSkyOnly ? readPlainSky : readCityView}
        reducedMotion
        onLoadingChange={(isLoading) => {
          if (!isLoading) {
            document.documentElement.dataset.ready = "";
          }
        }}
      >
        {lot && view ? <StillLens origin={[lot.building[0], 0, lot.building[1]]} view={view} /> : null}
        {lot && trophy ? (
          <TrailKitSplats
            cloud={trophy}
            instances={[
              {
                model: trophyModel,
                position: [lot.building[0], RING_FLOOR, lot.building[1]],
                scale: 1,
                tint: "#ffffff",
              },
            ]}
            theme={cityLampLooks[theme.value]}
            mood={mood}
            reducedMotion
          />
        ) : null}
        {shot ? <StillCutter shot={shot} /> : null}
      </CareerCityScene>,
    );
  }

  if (onlyTheme) {
    show({ theme: onlyTheme });
  }
  return (shot) => show({ theme: shot.theme, shot });
}
