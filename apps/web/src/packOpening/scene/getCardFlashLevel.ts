import { cardSuspense } from "@/packOpening/scene/cardSuspense";

export function getCardFlashLevel(age: number): number {
  const progress = (age - cardSuspense.flashStart) / cardSuspense.flashSeconds;
  return progress > 0 && progress < 1 ? Math.sin(progress * Math.PI) : 0;
}
