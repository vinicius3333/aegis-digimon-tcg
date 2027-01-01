const ordinaryWords =
  /\b(?:an?|and|any|cards?|colors?|cost|different|digimon|digivolution|dp|effects?|in|inherited|keywords?|less|level|lower|more|no|one|or|same|tamers?|than|that|the|this|traits?|with)\b/i;

export function bracketPlainName(text: string, name = "", owner = "", place = ""): string {
  const isName = !ordinaryWords.test(name) && name.trim().split(" ").length <= 3;
  const title = name.trim().replace(/(?<![\w'])[a-z]/g, (letter) => letter.toUpperCase());
  return isName ? `with [${title}] in ${owner} ${place}` : text;
}
