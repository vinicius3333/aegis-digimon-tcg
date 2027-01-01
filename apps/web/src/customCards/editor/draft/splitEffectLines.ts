const effectBreak = /\n(?!\s*[-・•·●*])/;

export function splitEffectLines(text = ""): string[] {
  return text
    .split(effectBreak)
    .map((line) => line.trim())
    .filter((line) => line !== "");
}
