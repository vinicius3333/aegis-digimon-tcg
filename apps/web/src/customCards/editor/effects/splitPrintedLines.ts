import { splitPrintedClauses } from "@aegis/shared/effects/printedClauses";

export function splitPrintedLines(text: string): string[] {
  return splitPrintedClauses(text)
    .reduce((printed, clause) => printed.replace(clause.text, () => `\n${clause.text}`), text)
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");
}
