import { ReplayDecisionQuality } from "@aegis/shared/replays/analysis/ReplayDecisionQuality";

export type ReplayRolloutSample = { reward: number; terminal: boolean };

export type ReplayDecisionRating = {
  values: (number | undefined)[];
  margins: (number | undefined)[];
  best: number;
  typicalSample: number;
  loss: number;
  lossMargin: number | undefined;
  quality: ReplayDecisionQuality;
  settled: boolean;
  active: boolean[];
};

type Params = {
  samples: readonly (readonly (ReplayRolloutSample | undefined)[])[];
  chosen: number;
  rootValue: number;
};

const TERMINAL_WEIGHT = 0.7;
const TERMINAL_FLOOR = 0.05;
const TERMINAL_CEILING = 0.95;
const SPREAD_FLOOR = 0.1;
const SETTLED_MARGIN = 0.05;
const MIN_SAMPLES_FOR_ERROR = 6;
const GREAT_LEAD = 0.2;
const GREAT_LEAD_FLOOR = 0.1;
const STUDENT_T_975 = [
  12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12,
];
const GRADED = Object.values(ReplayDecisionQuality).filter((entry) => entry.isGraded);

export function rateReplayDecision({ samples, chosen, rootValue }: Params): ReplayDecisionRating {
  const rewards = samples.map((row) =>
    row.map((sample) => (sample === undefined ? undefined : blend(sample, rootValue))),
  );
  const summaries = rewards.map((row) => summarize(row.filter((reward): reward is number => reward !== undefined)));
  const best = summaries.reduce(
    (leader, summary, candidate) => ((summary.mean ?? -1) > (summaries[leader]!.mean ?? -1) ? candidate : leader),
    chosen,
  );
  const rival = best === chosen ? findRunnerUp({ summaries, best }) : chosen;
  const difference = rival === undefined ? summarize([]) : summarizePairs({ rewards, best, rival });
  const loss = best === chosen ? 0 : Math.max(0, difference.mean ?? 0);
  const lossMargin = best === chosen ? undefined : difference.margin;
  const quality = classify({ best, chosen, loss, difference });
  const bestSummary = summaries[best]!;
  return {
    values: summaries.map((summary) => summary.mean),
    margins: summaries.map((summary) => summary.margin),
    best,
    typicalSample: findTypicalSample({ rewards: rewards[best]!, mean: bestSummary.mean ?? 0 }),
    loss,
    lossMargin,
    quality,
    settled: isSettled({ best, chosen, difference, quality }),
    active: summaries.map(
      (summary, candidate) =>
        candidate === chosen ||
        candidate === best ||
        summary.mean === undefined ||
        summary.mean + (summary.margin ?? 1) >= (bestSummary.mean ?? 0) - (bestSummary.margin ?? 1),
    ),
  };
}

function blend(sample: ReplayRolloutSample, rootValue: number): number {
  if (!sample.terminal) {
    return sample.reward;
  }
  const blended = TERMINAL_WEIGHT * sample.reward + (1 - TERMINAL_WEIGHT) * rootValue;
  return Math.min(TERMINAL_CEILING, Math.max(TERMINAL_FLOOR, blended));
}

type TypicalSampleParams = { rewards: readonly (number | undefined)[]; mean: number };

function findTypicalSample({ rewards, mean }: TypicalSampleParams): number {
  const distances = rewards.map((reward) => (reward === undefined ? Infinity : Math.abs(reward - mean)));
  return distances.indexOf(Math.min(...distances));
}

type Summary = { mean: number | undefined; margin: number | undefined; count: number };

function summarize(values: readonly number[]): Summary {
  if (values.length === 0) {
    return { mean: undefined, margin: undefined, count: 0 };
  }
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  if (values.length < 2) {
    return { mean, margin: undefined, count: values.length };
  }
  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1);
  const spread = Math.max(SPREAD_FLOOR, Math.sqrt(variance));
  const critical = STUDENT_T_975[values.length - 2] ?? 1.96;
  return { mean, margin: (critical * spread) / Math.sqrt(values.length), count: values.length };
}

function summarizePairs({
  rewards,
  best,
  rival,
}: {
  rewards: readonly (readonly (number | undefined)[])[];
  best: number;
  rival: number;
}): Summary {
  const differences: number[] = [];
  rewards[best]!.forEach((reward, sample) => {
    const other = rewards[rival]![sample];
    if (reward !== undefined && other !== undefined) {
      differences.push(reward - other);
    }
  });
  return summarize(differences);
}

function findRunnerUp({ summaries, best }: { summaries: readonly Summary[]; best: number }): number | undefined {
  let runnerUp: number | undefined;
  summaries.forEach((summary, candidate) => {
    if (candidate === best || summary.mean === undefined) {
      return;
    }
    if (runnerUp === undefined || summary.mean > summaries[runnerUp]!.mean!) {
      runnerUp = candidate;
    }
  });
  return runnerUp;
}

type ClassifyParams = { best: number; chosen: number; loss: number; difference: Summary };

function classify({ best, chosen, loss, difference }: ClassifyParams): ReplayDecisionQuality {
  const margin = difference.margin ?? Infinity;
  if (best === chosen) {
    return isClearlyAhead(difference) ? ReplayDecisionQuality.GREAT.value : ReplayDecisionQuality.BEST.value;
  }
  const lower = Math.max(0, loss - margin);
  if (loss + margin <= ReplayDecisionQuality.GOOD.maxLoss) {
    return getBand(loss);
  }
  if (lower < ReplayDecisionQuality.INACCURACY.minLoss || difference.count < MIN_SAMPLES_FOR_ERROR) {
    return ReplayDecisionQuality.UNCERTAIN.value;
  }
  return getBand(lower);
}

function isClearlyAhead({ mean = 0, margin = Infinity, count }: Summary): boolean {
  return count >= MIN_SAMPLES_FOR_ERROR && mean >= GREAT_LEAD && mean - margin >= GREAT_LEAD_FLOOR;
}

function getBand(loss: number): ReplayDecisionQuality {
  return GRADED.find((entry) => loss <= entry.maxLoss)!.value;
}

type SettledParams = {
  best: number;
  chosen: number;
  difference: Summary;
  quality: ReplayDecisionQuality;
};

function isSettled({ best, chosen, difference, quality }: SettledParams): boolean {
  const { mean = 0, margin } = difference;
  if (margin === undefined) {
    return false;
  }
  if (margin <= SETTLED_MARGIN) {
    return true;
  }
  if (best === chosen) {
    const mayBeGreat = mean >= GREAT_LEAD && quality !== ReplayDecisionQuality.GREAT.value;
    return !mayBeGreat && mean - margin >= -ReplayDecisionQuality.GOOD.maxLoss;
  }
  if (quality === ReplayDecisionQuality.UNCERTAIN.value) {
    return false;
  }
  return (
    getBand(Math.max(0, mean - margin)) === getBand(mean + margin) ||
    mean + margin <= ReplayDecisionQuality.GOOD.maxLoss
  );
}
