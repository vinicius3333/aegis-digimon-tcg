const ONE_LINE_MAX = 40;
const BREAK_SEARCH_MAX = 10;

function splitNearMiddle(letters: readonly string[]): string[] {
  const middle = letters.length / 2;
  const spaces = letters.flatMap((letter, index) =>
    letter === " " && Math.abs(index - middle) <= BREAK_SEARCH_MAX ? index : [],
  );
  const [space] = spaces.sort((first, second) => Math.abs(first - middle) - Math.abs(second - middle));
  const end = space ?? Math.ceil(middle);
  return [letters.slice(0, end), letters.slice(end)].map((line) => line.join("").trim());
}

function estimateWidth(line: string): number {
  return Array.from(line).reduce((width, letter) => {
    if (letter > "\u024f") {
      return width + 1;
    }
    return width + (/[A-ZÀ-Þmw@%&]/.test(letter) ? 0.78 : 0.56);
  }, 0);
}

export function getCardSignature(creatorName?: string) {
  const text = creatorName?.trim() || "CUSTOM";
  const letters = Array.from(text);
  const isLong = letters.length > ONE_LINE_MAX;
  const lines = isLong ? splitNearMiddle(letters) : [text];
  const width = Math.max(...lines.map(estimateWidth));
  const maxFontSize = isLong ? 2.9 : 3.7;
  const height = isLong
    ? Math.min(66, Math.max(31, 4 + width * maxFontSize))
    : Math.min(74, Math.max(31, 4 + letters.length * 2.6));
  return { text, lines, height, maxFontSize, fontSize: Math.min(maxFontSize, (height - 4) / width) };
}
