const stated =
  /\bdigimon with ?((?:the ?)?\[[^\]]+\](?:(?:, ?| ?or ?|\/)\[[^\]]+\]){0,5} ?(?:trait|in its (?:name|text|traits)))/gi;

export function restateSuchCards(text: string): string {
  const looks = [...text.matchAll(stated)].map(([, look = ""]) => look);
  const [look] = looks;
  if (!look || looks.length > 1) {
    return text;
  }
  return text
    .replace(/\b(\d+ of your) such digimon\b/gi, `$1 Digimon with ${look}`)
    .replace(/\b(?:such an?|an? such) digimon card\b/gi, `a Digimon card with ${look}`);
}
