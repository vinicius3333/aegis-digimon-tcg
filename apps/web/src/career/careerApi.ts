import type { CareerShopStarter } from "@aegis/shared/career/CareerShopStarter";
import type {
  CareerCounts,
  CareerDeck,
  CareerDeckInput,
  CareerDeckSnapshot,
  CareerDeckSaveResult,
  CareerLeagueJoin,
  CareerPackResult,
  CareerProgress,
  CareerState,
} from "@aegis/shared/career/CareerContracts";
import type { CareerScope } from "@aegis/shared/career/CareerScope";
import type { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { request } from "@/account/client";
import type { CareerOpeningOrder } from "@/career/boosters/CareerOpeningOrder";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";

export type CareerFoeDeck = Pick<CareerDeck, "mainDeck" | "eggDeck">;

type DeckParams = { scope: CareerScope; id: string; season?: number; expectedDeck: CareerDeckSnapshot };

type CardOrder = { cards: CareerCounts; expectedOwned: CareerCounts };

type CraftOrder = CardOrder & { requiresDeckSlot?: boolean };

function post<Result = CareerState>(path: string, body: unknown): Promise<Result> {
  return request<Result>(`/career${path}`, { method: "POST", body: JSON.stringify(body) });
}

export const careerApi = {
  load: () => request<CareerState>("/career"),
  loadProgress: () => request<CareerProgress>("/career/progress"),
  loadFoeDeck: (foeId: string) => request<CareerFoeDeck>(`/career/foes/${encodeURIComponent(foeId)}/deck`),
  start: (starter: CareerStarter) => post("/start", { starter }),
  buyStarter: (starter: CareerShopStarter) => post("/starters", { starter }),
  buyPacks: (order: CareerPackOrder) => post("/packs", order),
  openPacks: (order: CareerOpeningOrder) => post<CareerPackResult>("/packs/open", order),
  craftCards: (order: CraftOrder) => post("/cards/craft-all", order),
  dismantleCards: (order: CardOrder) => post("/cards/dismantle", order),
  chooseCard: (cardId: string) => post("/cards/choose", { cardId }),
  saveDeck: (deck: CareerDeckInput) => post<CareerDeckSaveResult>("/decks", deck),
  deleteDeck: ({ scope, id, ...confirmation }: DeckParams) =>
    request<CareerState>(`/career/decks/${scope}/${encodeURIComponent(id)}`, {
      method: "DELETE",
      body: JSON.stringify(confirmation),
    }),
  joinLeague: (choice: CareerLeagueJoin & { season: number }) => post("/league/join", choice),
  claimLeaguePacks: (order: CareerPackOrder & { season: number }) => post("/league/packs", order),
};
