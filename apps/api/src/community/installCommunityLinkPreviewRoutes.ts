import { cardImageUrls } from "@aegis/shared/cards/images";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { CardKind } from "@aegis/shared/schema/enums";
import type { CommunityDeck } from "@aegis/shared";
import type { CommunityPlayer } from "@aegis/shared/decks/CommunityPlayer";
import type { Express, NextFunction, Request, Response } from "express";
import {
  buildLinkPreviewPage,
  SITE_DESCRIPTION,
  SITE_IMAGE_PATH,
  SITE_NAME,
} from "#api/community/buildLinkPreviewPage";
import type { CommunityDeckStore } from "#api/community/CommunityDeckStore";

type Params = {
  app: Express;
  store: CommunityDeckStore;
};

type Preview = {
  path: string;
  title: string;
  description: string;
  imagePath: string;
  themeColor?: string;
};

const ACCENT_COLOR = "#c0267a";

const DECK_COLORS: Record<string, string> = {
  Red: "#e23b3b",
  Blue: "#2f8ee5",
  Yellow: "#f2c230",
  Green: "#2fa86a",
  White: "#d9dee6",
  Black: "#3a4150",
  Purple: "#8a4fd6",
};

const TIER_COLORS: Record<string, string> = {
  bronze: "#c08452",
  silver: "#b8c0cc",
  gold: "#e8c15a",
  platinum: "#e3ebf5",
  diamond: "#c6a4f1",
};

const KEY_DIGIMON_LIMIT = 3;

const GENERIC_PREVIEW: Preview = {
  path: "/",
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  imagePath: SITE_IMAGE_PATH,
};

export function installCommunityLinkPreviewRoutes({ app, store }: Params): void {
  app.get("/link-preview/community/decks/:id", (req: Request<{ id: string }>, res: Response, next: NextFunction) => {
    store
      .deck(req.params.id)
      .then((deck) => sendPreview(res, deck ? buildDeckPreview(deck) : GENERIC_PREVIEW))
      .catch(next);
  });

  app.get(
    "/link-preview/community/players/:accountId",
    (req: Request<{ accountId: string }>, res: Response, next: NextFunction) => {
      store
        .player(req.params.accountId)
        .then((player) =>
          sendPreview(
            res,
            player && (player.decks.length || player.showcaseDeck) ? buildPlayerPreview(player) : GENERIC_PREVIEW,
          ),
        )
        .catch(next);
    },
  );
}

function sendPreview(res: Response, preview: Preview): void {
  res.set({
    "Cache-Control": "private, max-age=300",
    "Content-Security-Policy": "default-src 'none'",
    Vary: "User-Agent",
  });
  res.type("html").send(buildLinkPreviewPage({ origin: getWebOrigin(), ...preview }));
}

function getWebOrigin(): string {
  return process.env.AEGIS_WEB_URL ?? "http://localhost:5173";
}

function buildDeckPreview(deck: CommunityDeck): Preview {
  const colors = deck.colors.length ? deck.colors.join("/") : "Colorless";
  const legality = deck.legal ? "Standard legal" : "Not Standard legal";
  const definitions = deck.mainDeck.map((cardId) => getCardDefinition(cardId));
  const countKind = (kind: CardKind) => definitions.filter((card) => card?.kinds[0] === kind).length;
  const keyDigimon = findKeyDigimon(deck.mainDeck);
  const lines = [
    `${colors} deck · ${legality} · ${deck.mainDeck.length} cards + ${count(deck.eggDeck.length, "egg")}`,
    keyDigimon.length ? `Key Digimon: ${keyDigimon.join(", ")}` : null,
    `${countKind(CardKind.Digimon)} Digimon · ${count(countKind(CardKind.Tamer), "Tamer")} · ${count(countKind(CardKind.Option), "Option")}`,
    [
      count(deck.likeCount, "like"),
      count(deck.copyCount, "copy", "copies"),
      deck.hasGuide ? "Includes a deck guide" : null,
    ]
      .filter(Boolean)
      .join(" · "),
  ];
  return {
    path: `/community/decks/${encodeURIComponent(deck.id)}`,
    title: `${deck.name} by ${deck.author.displayName}`,
    description: lines.filter(Boolean).join("\n"),
    imagePath: findDeckCoverImagePath(deck) ?? SITE_IMAGE_PATH,
    themeColor: DECK_COLORS[deck.colors[0] ?? ""] ?? ACCENT_COLOR,
  };
}

function findKeyDigimon(cardIds: string[]): string[] {
  const best = new Map<string, { level: number; copies: number }>();
  for (const cardId of cardIds) {
    const card = getCardDefinition(cardId);
    if (!card?.kinds.includes(CardKind.Digimon)) continue;
    const current = best.get(card.nameEn);
    best.set(card.nameEn, {
      level: Math.max(current?.level ?? 0, card.level ?? 0),
      copies: (current?.copies ?? 0) + 1,
    });
  }
  return [...best.entries()]
    .sort(([, left], [, right]) => right.level - left.level || right.copies - left.copies)
    .slice(0, KEY_DIGIMON_LIMIT)
    .map(([name]) => name);
}

function count(value: number, singular: string, plural = `${singular}s`): string {
  return `${value.toLocaleString("en-US")} ${value === 1 ? singular : plural}`;
}

function findDeckCoverImagePath(deck: CommunityDeck): string | undefined {
  if (!deck.coverCardId) {
    return undefined;
  }
  const mainIndex = deck.mainDeck.indexOf(deck.coverCardId);
  const artId =
    mainIndex >= 0 ? deck.mainDeckArts[mainIndex] : deck.eggDeckArts[deck.eggDeck.indexOf(deck.coverCardId)];
  return cardImageUrls(deck.coverCardId, artId)[0];
}

function buildPlayerPreview(player: CommunityPlayer): Preview {
  const deckCount = player.decks.length + (player.showcaseDeck ? 1 : 0);
  const stats = player.stats;
  const memberSince = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    player.memberSince,
  );
  const tier = player.equippedRankedTier;
  const lines = [
    [
      count(deckCount, "public deck"),
      count(player.totals.likes, "like"),
      count(player.totals.copies, "copy", "copies"),
    ].join(" · "),
    player.showcaseDeck ? `Showcase: ${player.showcaseDeck.name}` : null,
    stats?.matches
      ? [
          count(stats.matches, "match", "matches"),
          `${Math.round((stats.wins / stats.matches) * 100)}% win rate`,
          stats.tournamentsWon ? count(stats.tournamentsWon, "tournament win") : null,
        ]
          .filter(Boolean)
          .join(" · ")
      : null,
    tier ? `Ranked season reward: ${tier.charAt(0).toUpperCase()}${tier.slice(1)}` : null,
    `Member since ${memberSince}`,
  ];
  return {
    path: `/community/players/${encodeURIComponent(player.id)}`,
    title: `${player.displayName} on ${SITE_NAME}`,
    description: lines.filter(Boolean).join("\n"),
    imagePath: findPlayerImagePath(player),
    themeColor: (tier && TIER_COLORS[tier]) || ACCENT_COLOR,
  };
}

function findPlayerImagePath(player: CommunityPlayer): string {
  if (player.avatarId) {
    return `/avatars/digimon-world-1/${player.avatarId}.png`;
  }
  if (player.avatarUrl) {
    return player.avatarUrl;
  }
  const coverCardId =
    player.favoriteCardId ??
    player.showcaseDeck?.coverCardId ??
    player.decks.find((deck) => deck.coverCardId)?.coverCardId;
  return (coverCardId && cardImageUrls(coverCardId)[0]) || SITE_IMAGE_PATH;
}
