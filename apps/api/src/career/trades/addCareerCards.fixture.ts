import type { CareerCounts } from "@aegis/shared/career/CareerContracts";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { getCareerPrintings } from "@aegis/shared/career/getCareerPrintings";
import type { AccountStore } from "#api/accounts/AccountStore";
import { addCareerCounts } from "#api/career/addCareerCounts";
import { careerRecords } from "#api/career/careerRecords";

type Params = { accounts: AccountStore; accountId: string; printings: CareerCounts };

export async function addCareerCards({ accounts, accountId, printings }: Params): Promise<void> {
  const owner = { db: accounts.pool, accountId, scope: CareerScope.JOURNEY.value };
  const collection = await careerRecords.readCollection(owner);
  const cards = addCareerCounts({ counts: getCareerPrintings(collection), added: printings });
  await careerRecords.saveCollection({ ...owner, collection: { ...collection, cards, alternateArts: undefined } });
}
