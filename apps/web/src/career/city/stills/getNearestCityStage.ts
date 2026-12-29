import { cityStages } from "@/career/city/stills/cityStages";

type Params = { victoryCount: number };

export function getNearestCityStage({ victoryCount }: Params): (typeof cityStages)[number]["name"] {
  return cityStages.reduce((nearest, stage) =>
    Math.abs(stage.victories - victoryCount) < Math.abs(nearest.victories - victoryCount) ? stage : nearest,
  ).name;
}
