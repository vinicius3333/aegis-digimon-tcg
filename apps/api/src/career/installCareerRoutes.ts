import type { Express, Request, Response } from "express";
import { CareerErrorCode } from "@aegis/shared/career/CareerErrorCode";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import type { CareerTradeResult } from "@aegis/shared/career/trades/CareerTradeContracts";
import type { AuthSession } from "#api/accounts/AccountStore";
import { CareerError } from "#api/career/CareerError";
import type { CareerStore } from "#api/career/CareerStore";
import { getCareerFoeDeck } from "#api/career/decks/getCareerFoeDeck";
import { parseCareerDeckInput } from "#api/career/parseCareerDeckInput";
import { tokenBucketLimiter } from "#api/http/rateLimit";

type Params = {
  app: Express;
  store: CareerStore;
  session: (req: Request) => Promise<AuthSession | undefined>;
};

type Handler = (params: { accountId: string; body: Record<string, unknown>; req: Request }) => Promise<unknown>;

function parseScope(value: unknown): CareerScope {
  const scope = Object.values(CareerScope).find((entry) => entry.value === value);
  if (!scope) {
    throw new CareerError(CareerErrorCode.INVALID.value);
  }
  return scope.value;
}

export function installCareerRoutes({ app, store, session }: Params): void {
  const limit = tokenBucketLimiter({ capacity: 60, refillMs: 500 });

  const handle = (work: Handler, limited = true) => {
    return async (req: Request, res: Response) => {
      res.set("Cache-Control", "no-store");
      const auth = await session(req);
      if (!auth) {
        res.status(401).json({ error: "authentication_required" });
        return;
      }
      const accountId = auth.account.id;
      if (limited && !limit(accountId)) {
        res.status(429).json({ error: "too_many_requests" });
        return;
      }
      try {
        const body = typeof req.body === "object" && req.body !== null ? (req.body as Record<string, unknown>) : {};
        const result = await work({ accountId, body, req });
        res.json(result ?? (await store.getState(accountId)));
      } catch (error) {
        if (!(error instanceof CareerError)) {
          throw error;
        }
        res.status(error.status).json({ error: error.code });
      }
    };
  };

  const handleTrade = (work: Handler) =>
    handle(async (params): Promise<CareerTradeResult> => {
      await work(params);
      const { accountId } = params;
      return { state: await store.getState(accountId), trades: await store.trades.getTrades(accountId) };
    });

  app.get(
    "/career",
    handle(async () => undefined, false),
  );
  app.get(
    "/career/progress",
    handle(({ accountId }) => store.getProgress(accountId), false),
  );
  app.get(
    "/career/foes/:foeId/deck",
    handle(async ({ req }) => {
      const found = findCareerFoe(req.params.foeId);
      if (!found) {
        throw new CareerError(CareerErrorCode.INVALID.value);
      }
      return getCareerFoeDeck({ foeId: found.foe.id });
    }, false),
  );
  app.post(
    "/career/start",
    handle(({ accountId, body }) => store.start({ accountId, starter: body.starter })),
  );
  app.post(
    "/career/starters",
    handle(({ accountId, body }) => store.buyStarter({ accountId, starter: body.starter })),
  );
  app.post(
    "/career/packs",
    handle(({ accountId, body }) => store.buyPacks({ accountId, productId: body.productId, amount: body.amount })),
  );
  app.post(
    "/career/packs/open",
    handle(({ accountId, body }) =>
      store.openPacks({
        accountId,
        scope: parseScope(body.scope),
        season: body.season,
        productId: body.productId,
        amount: body.amount,
      }),
    ),
  );
  app.post(
    "/career/cards/craft",
    handle(({ accountId, body }) =>
      store.craftCard({ accountId, cardId: body.cardId, expectedOwned: body.expectedOwned }),
    ),
  );
  app.post(
    "/career/cards/craft-all",
    handle(({ accountId, body }) =>
      store.craftCards({
        accountId,
        cards: body.cards,
        expectedOwned: body.expectedOwned,
        requiresDeckSlot: body.requiresDeckSlot,
      }),
    ),
  );
  app.post(
    "/career/cards/dismantle",
    handle(({ accountId, body }) =>
      store.dismantleCards({ accountId, cards: body.cards, expectedOwned: body.expectedOwned }),
    ),
  );
  app.post(
    "/career/cards/choose",
    handle(({ accountId, body }) => store.chooseCard({ accountId, cardId: body.cardId })),
  );
  app.post(
    "/career/decks",
    handle(async ({ accountId, body }) => {
      const input = parseCareerDeckInput(body);
      if (!input) {
        throw new CareerError(CareerErrorCode.INVALID.value);
      }
      const { scope, id, ...deck } = input;
      const savedDeckId = await store.saveDeck({
        accountId,
        scope,
        id,
        deck,
        expectedDeck: body.expectedDeck,
        season: body.season,
      });
      return { ...(await store.getState(accountId)), savedDeckId };
    }),
  );
  app.delete(
    "/career/decks/:scope/:id",
    handle(({ accountId, body, req }) =>
      store.deleteDeck({
        accountId,
        expectedDeck: body.expectedDeck,
        season: body.season,
        scope: parseScope(req.params.scope),
        id: String(req.params.id),
      }),
    ),
  );
  app.post(
    "/career/league/join",
    handle(({ accountId, body }) =>
      store.league.join({
        accountId,
        season: body.season,
        expectedDeck: body.expectedDeck,
        starter: body.starter,
        deckId: body.deckId,
        accountDeckId: body.accountDeckId,
      }),
    ),
  );
  app.post(
    "/career/league/packs",
    handle(({ accountId, body }) =>
      store.league.claimPacks({ accountId, season: body.season, productId: body.productId, amount: body.amount }),
    ),
  );
  app.post(
    "/career/challenges/claim",
    handle(({ accountId, body }) => store.claimChallenge({ accountId, challenge: body.challenge, tier: body.tier })),
  );
  app.get(
    "/career/trades",
    handle(({ accountId }) => store.trades.getTrades(accountId), false),
  );
  app.get(
    "/career/trades/friends/:id",
    handle(({ accountId, req }) => store.trades.getOptions({ accountId, friendId: req.params.id })),
  );
  app.post(
    "/career/trades",
    handleTrade(({ accountId, body }) =>
      store.trades.offer({
        accountId,
        friendId: body.friendId,
        givesId: body.givesId,
        receivesId: body.receivesId,
      }),
    ),
  );
  app.post(
    "/career/trades/:id/accept",
    handleTrade(({ accountId, req }) => store.trades.accept({ accountId, tradeId: req.params.id })),
  );
  app.post(
    "/career/trades/:id/decline",
    handleTrade(({ accountId, req }) => store.trades.decline({ accountId, tradeId: req.params.id })),
  );
  app.post(
    "/career/trades/:id/cancel",
    handleTrade(({ accountId, req }) => store.trades.cancel({ accountId, tradeId: req.params.id })),
  );
}
