import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import type { ReadingContext } from "#api/customCards/suggestion/printed/ReadingContext";

export type PrintedPartParams = Omit<ReadingContext, "event"> & { clause: FoldedClause; isContinuous?: boolean };
