import type { CareerProgress } from "@aegis/shared/career/CareerContracts";

type HomeCareerRecord = { accountId: string; progress: CareerProgress };

const storageKey = "aegis.home-career.progress";

function isProgress(progress: Partial<CareerProgress> | undefined): progress is CareerProgress {
  return (
    progress?.victories === null ||
    (Array.isArray(progress?.victories) && "missions" in progress && Array.isArray(progress.missions))
  );
}

export const homeCareerRecord = {
  read(): HomeCareerRecord | undefined {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null") as Partial<HomeCareerRecord> | null;
      return saved?.accountId && isProgress(saved.progress)
        ? { accountId: saved.accountId, progress: saved.progress }
        : undefined;
    } catch {
      return undefined;
    }
  },
  save(record: HomeCareerRecord): void {
    try {
      localStorage.setItem(storageKey, JSON.stringify(record));
    } catch {
      return;
    }
  },
  clear(): void {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      return;
    }
  },
};
