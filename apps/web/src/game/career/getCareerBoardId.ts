import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";

const boards: Readonly<Record<string, string>> = {
  "native-forest": "panorama-plains",
  "drill-tunnel": "dark-network",
  "great-canyon": "server-canyon",
  "misty-trees": "wire-woods",
  "factorial-town": "cyber-hub",
  freezeland: "nexus",
  "gear-savanna": "skyfall",
  "mount-infinity": "sanctum",
};
const postgameBoard = "dark-network";

type Params = { foeId: string | undefined };

export function getCareerBoardId({ foeId }: Params): string | undefined {
  const region = findCareerFoe(foeId)?.region;
  return region?.isPostgame ? postgameBoard : boards[region?.id ?? ""];
}
