export interface LeaveCause {
  sourceCardId: string;
  sourcePermanentId?: string;
  timing?: string;
  alreadyPrevented?: boolean;
}
