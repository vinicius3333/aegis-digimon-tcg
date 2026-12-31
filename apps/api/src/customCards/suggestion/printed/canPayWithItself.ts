import type { CardPlace } from "#api/customCards/suggestion/printed/CardPlace";

type Params = { body: string; cardPlace: CardPlace | undefined };

const payment = /\bby [a-z]+ing [^,]+/;

export function canPayWithItself({ body, cardPlace }: Params): boolean {
  const words = payment.exec(body)?.[0].split(" ") ?? [];
  return cardPlace !== undefined && body.includes("play this card") && words.includes(cardPlace);
}
