const DAY = "/career-trail/";
const NIGHT = `${DAY}night/`;
const ALWAYS_DARK = "/back-dimension";

type Params = { path: string; isDark: boolean };

export function getThemedStillPath({ path, isDark }: Params): string {
  return isDark && !path.includes(ALWAYS_DARK) ? path.replace(DAY, NIGHT) : path;
}
