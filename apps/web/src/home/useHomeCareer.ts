import type { CareerProgress } from "@aegis/shared/career/CareerContracts";
import { useEffect, useState } from "react";
import { careerApi } from "@/career/careerApi";
import { homeCareerRecord } from "@/home/homeCareerRecord";
import { useHomeCareerShown } from "@/home/useHomeCareerShown";

type Params = { accountId: string | undefined; accountReady: boolean };

type Result = { progress: CareerProgress | undefined; isPending: boolean };

const newPlayer: CareerProgress = { victories: null };

export function useHomeCareer({ accountId, accountReady }: Params): Result {
  const isShown = useHomeCareerShown();
  const [record] = useState(homeCareerRecord.read);
  const [answer, setAnswer] = useState<typeof record>();
  const [wasWelcomed] = useState(!accountReady && !record);

  useEffect(() => {
    if (accountReady && !accountId) {
      homeCareerRecord.clear();
    }
    if (!isShown || !accountId) {
      return;
    }
    let isCurrent = true;
    careerApi.loadProgress().then(
      (progress) => {
        if (isCurrent) {
          homeCareerRecord.save({ accountId, progress });
          setAnswer({ accountId, progress });
        }
      },
      () => {
        if (isCurrent) {
          setAnswer({ accountId, progress: newPlayer });
        }
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [accountId, accountReady, isShown]);

  function getProgress(): CareerProgress | undefined {
    if (!accountReady) {
      return record?.progress ?? newPlayer;
    }
    if (!accountId) {
      return newPlayer;
    }
    const known = record?.accountId === accountId ? record.progress : undefined;
    const latest = answer?.accountId === accountId ? answer.progress : undefined;
    const keepsShape = !known || !latest || (known.victories === null) === (latest.victories === null);
    return (keepsShape ? latest : undefined) ?? known ?? (wasWelcomed ? newPlayer : undefined);
  }

  const progress = isShown ? getProgress() : undefined;
  return { progress, isPending: isShown && !progress };
}
