import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import type { CareerMatch } from "@/career/CareerMatch";
import { CareerMusicTheme } from "@/design/CareerMusicTheme";

export function getCareerMatchMusic({ foeId }: CareerMatch): CareerMusicTheme {
  return findCareerFoe(foeId)?.foe.boss ? CareerMusicTheme.BOSS.value : CareerMusicTheme.BATTLE.value;
}
