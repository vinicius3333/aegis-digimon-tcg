import { CareerMission } from "#shared/career/CareerMission";

const {
  FIRST_WIN,
  THREE_FIGHTS,
  TWO_RIVALS,
  GOAL,
  BOSS,
  QUICK_WIN,
  SAFE_WIN,
  FIVE_WINS,
  WIN_STREAK,
  FOUR_RIVALS,
  THREE_GOALS,
  TWO_BOSSES,
} = CareerMission;

type MissionEntry = (typeof CareerMission)[keyof typeof CareerMission];

export const careerMissionDays: readonly (readonly [MissionEntry, MissionEntry, MissionEntry])[] = [
  [FIRST_WIN, GOAL, WIN_STREAK],
  [THREE_FIGHTS, BOSS, FOUR_RIVALS],
  [TWO_RIVALS, QUICK_WIN, THREE_GOALS],
  [FIRST_WIN, SAFE_WIN, TWO_BOSSES],
  [THREE_FIGHTS, GOAL, FIVE_WINS],
  [TWO_RIVALS, BOSS, WIN_STREAK],
  [FIRST_WIN, QUICK_WIN, FOUR_RIVALS],
  [THREE_FIGHTS, SAFE_WIN, THREE_GOALS],
  [TWO_RIVALS, GOAL, FIVE_WINS],
  [FIRST_WIN, BOSS, WIN_STREAK],
  [THREE_FIGHTS, QUICK_WIN, TWO_BOSSES],
  [TWO_RIVALS, SAFE_WIN, FIVE_WINS],
];
