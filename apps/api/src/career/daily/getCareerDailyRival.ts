import type { CareerDailyRival } from "@aegis/shared/career/CareerContracts";
import { getCareerDay } from "@aegis/shared/career/getCareerDay";
import { listPerks } from "@aegis/shared/roguelike/listPerks";
import { PerkKind } from "@aegis/shared/roguelike/PerkKind";
import type { CareerVictoryRecord } from "#api/career/careerRecords";

type Params = { victories: readonly CareerVictoryRecord[]; now: number };

export function getCareerDailyRival({ victories, now }: Params): Omit<CareerDailyRival, "isPaid"> | undefined {
  const { index, startsAt } = getCareerDay({ now });
  const rivals = victories.filter(({ firstAt }) => firstAt < startsAt);
  const anomalies = listPerks(PerkKind.ANOMALY.value);
  const rival = rivals[index % rivals.length];
  const round = Math.floor(index / rivals.length);
  return rival && { foeId: rival.foeId, anomaly: anomalies[(index + round) % anomalies.length]! };
}
