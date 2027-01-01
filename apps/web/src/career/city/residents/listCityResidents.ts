import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { getFoeLotId } from "@/career/city/places/getFoeLotId";
import type { CityResident } from "@/career/city/residents/CityResident";
import { hasStandeeCutOut } from "@/career/standee/hasStandeeCutOut";

type Params = { victories: readonly string[]; limit: number; turn: number };

export function listCityResidents({ victories, limit, turn }: Params): CityResident[] {
  const [newest, ...others] = victories
    .filter((foeId) => getFoeLotId({ foeId }))
    .flatMap((foeId) => findCareerFoe(foeId)?.foe ?? [])
    .filter(({ name }) => hasStandeeCutOut(name))
    .reverse();
  if (!newest) {
    return [];
  }
  const start = others.length > 0 ? (turn * (limit - 1)) % others.length : 0;
  const shown = [newest, ...others.slice(start), ...others.slice(0, start)].slice(0, limit);
  return shown.map(({ id, name }) => ({ id, name }));
}
