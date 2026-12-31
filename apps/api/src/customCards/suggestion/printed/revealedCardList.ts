import { revealedCard } from "#api/customCards/suggestion/printed/revealedCard";

export const revealedCardList = String.raw`${revealedCard}(?:(?:,or | or |,and | and |,)(?:${revealedCard}|(?<=or |,)\{cards\}))*`;
