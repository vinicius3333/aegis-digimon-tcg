import { careerEconomy } from "#shared/career/careerEconomy";
import { getCareerBaseCardId } from "#shared/career/getCareerBaseCardId";
import { getCareerCraftCost } from "#shared/career/getCareerCraftCost";
import { resolveCardArt } from "#shared/cards/arts";

type Params = { cardId: string };

export function getCareerDismantleValue({ cardId: printingId }: Params): number | undefined {
  const cardId = getCareerBaseCardId(printingId);
  const cost = getCareerCraftCost({ cardId });
  if (cost === undefined) {
    return undefined;
  }
  const normal = cost * careerEconomy.dismantleShare;
  if (printingId === cardId) {
    return normal;
  }
  return resolveCardArt(cardId, printingId).artId === printingId
    ? normal * careerEconomy.alternateArtMultiplier
    : undefined;
}
