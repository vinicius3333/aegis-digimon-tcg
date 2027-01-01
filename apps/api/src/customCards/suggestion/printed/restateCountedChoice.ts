const countedPlay = /^play (?:an?|1|one) ?(\[[^\]]+\]) ?token\b/i;

export function restateCountedChoice(
  text: string,
  minimum = "",
  counted = "",
  first = "",
  maximum = "",
  other = "",
): string {
  if (Number(maximum) !== Number(minimum) - 1) {
    return text;
  }
  const [, token] = countedPlay.exec(first) ?? [];
  const restated = token ? other.replace(/^play it\b/i, `play 1 ${token} Token`) : other;
  return `if there are ${minimum} or more ${counted}, ${first}. Otherwise, ${restated}`;
}
