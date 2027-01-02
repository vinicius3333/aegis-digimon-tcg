import type { CSSProperties } from "react";

const WIDE = { columns: 8, peekRows: 2.17 };
const TALL = { fewColumns: 3, columns: 4, fewCards: 12, rows: 4, peekRows: 4.3 };
const SINGLE_ROW_CARDS = 5;

type RowParams = { count: number; columns: number; rows: number; peekRows: number };

function getShownRows({ count, columns, rows, peekRows }: RowParams): number {
  const needed = Math.ceil(count / columns);
  return needed > rows ? peekRows : needed;
}

export function getPullGridStyle(count: number): CSSProperties {
  const wide = count <= SINGLE_ROW_CARDS ? count : Math.min(WIDE.columns, Math.ceil(count / 2));
  const tall = Math.min(count, count <= TALL.fewCards ? TALL.fewColumns : TALL.columns);
  return {
    "--wide-columns": wide,
    "--wide-rows": getShownRows({ count, columns: wide, rows: 2, peekRows: WIDE.peekRows }),
    "--tall-columns": tall,
    "--tall-rows": getShownRows({ count, columns: tall, rows: TALL.rows, peekRows: TALL.peekRows }),
  } as CSSProperties;
}
