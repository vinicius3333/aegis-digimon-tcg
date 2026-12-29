import { CareerFoeAccess } from "@aegis/shared/career/CareerFoeAccess";
import { getCareerFoeAccess } from "@aegis/shared/career/getCareerFoeAccess";
import { TrailStopState } from "@/career/journey/trail/TrailStopState";

type Params = { foeId: string; victories: readonly string[]; currentFoeId: string | undefined };

export function getTrailStopState({ foeId, victories, currentFoeId }: Params): TrailStopState {
  if (victories.includes(foeId)) {
    return TrailStopState.BEATEN.value;
  }
  if (foeId === currentFoeId) {
    return TrailStopState.CURRENT.value;
  }
  const access = getCareerFoeAccess({ foeId, victories });
  return access === CareerFoeAccess.OPEN.value ? TrailStopState.OPEN.value : TrailStopState.LOCKED.value;
}
