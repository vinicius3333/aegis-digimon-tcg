import type { CareerShopStarter } from "@aegis/shared/career/CareerShopStarter";
import type {
  CareerCounts,
  CareerDeck,
  CareerDeckInput,
  CareerDeckSnapshot,
  CareerDeckSaveResult,
  CareerPackResult,
  CareerProgress,
  CareerState,
} from "@aegis/shared/career/CareerContracts";
import type { CareerChallenge } from "@aegis/shared/career/CareerChallenge";
import type {
  CareerTradeOffer,
  CareerTradeOptions,
  CareerTradeResult,
  CareerTrades,
} from "@aegis/shared/career/trades/CareerTradeContracts";
import type { CareerStarter } from "@aegis/shared/career/CareerStarter";
import type { Perk } from "@aegis/shared/roguelike/Perk";
import type { RoguelikeClaimResult } from "@aegis/shared/roguelike/RoguelikeClaimResult";
import { request } from "@/account/client";
import type { CareerPackChoice } from "@/career/result/CareerPackChoice";
import type { CareerPackOrder } from "@/career/shop/CareerPackOrder";

export type CareerFoeDeck = Pick<CareerDeck, "mainDeck" | "eggDeck">;

type DeckParams = { id: string; expectedDeck: CareerDeckSnapshot };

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
  openPacks: (order: CareerPackOrder) => post<CareerPackResult>("/packs/open", order),
  craftCards: (order: CraftOrder) => post("/cards/craft-all", order),
  dismantleCards: (order: CardOrder) => post("/cards/dismantle", order),
  choosePacks: (choice: CareerPackChoice) => post("/packs/choose", choice),
  saveDeck: (deck: CareerDeckInput) => post<CareerDeckSaveResult>("/decks", deck),
  deleteDeck: ({ id, ...confirmation }: DeckParams) =>
    request<CareerState>(`/career/decks/${encodeURIComponent(id)}`, {
      method: "DELETE",
      body: JSON.stringify(confirmation),
    }),
  claimChallenge: (challenge: CareerChallenge, tier: number) => post("/challenges/claim", { challenge, tier }),
  loadTrades: () => request<CareerTrades>("/career/trades"),
  loadTradeOptions: (friendId: string) =>
    request<CareerTradeOptions>(`/career/trades/friends/${encodeURIComponent(friendId)}`),
  offerTrade: (offer: CareerTradeOffer) => post<CareerTradeResult>("/trades", offer),
  acceptTrade: (id: string) => post<CareerTradeResult>(`/trades/${encodeURIComponent(id)}/accept`, {}),
  declineTrade: (id: string) => post<CareerTradeResult>(`/trades/${encodeURIComponent(id)}/decline`, {}),
  startArena: () => post("/roguelike/start", {}),
  chooseArenaPerk: (perk: Perk) => post("/roguelike/perk", { perk }),
  retireArena: () => post("/roguelike/retire", {}),
  claimArena: () => post<RoguelikeClaimResult>("/roguelike/claim", {}),
  cancelTrade: (id: string) => post<CareerTradeResult>(`/trades/${encodeURIComponent(id)}/cancel`, {}),
};
