export function getCareerBaseCardId(printingId: string): string {
  const suffix = printingId.indexOf("_P");
  return suffix < 0 ? printingId : printingId.slice(0, suffix);
}
