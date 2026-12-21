import { cardImageUrls } from "@aegis/shared/cards/images";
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
};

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
        .then((player) => sendPreview(res, player?.decks.length ? buildPlayerPreview(player) : GENERIC_PREVIEW))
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
  return {
    path: `/community/decks/${encodeURIComponent(deck.id)}`,
    title: `${deck.name} by ${deck.author.displayName}`,
    description: `${colors} deck by ${deck.author.displayName}. ${legality}. ${deck.likeCount} ${deck.likeCount === 1 ? "like" : "likes"} on ${SITE_NAME}.`,
    imagePath: findDeckCoverImagePath(deck) ?? SITE_IMAGE_PATH,
  };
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
  const deckCount = player.decks.length === 1 ? "1 public deck" : `${player.decks.length} public decks`;
  return {
    path: `/community/players/${encodeURIComponent(player.id)}`,
    title: `${player.displayName} on ${SITE_NAME}`,
    description: `${player.displayName} shares ${deckCount} on ${SITE_NAME}.`,
    imagePath: findPlayerImagePath(player),
  };
}

function findPlayerImagePath(player: CommunityPlayer): string {
  if (player.avatarId) {
    return `/avatars/digimon-world-1/${player.avatarId}.png`;
  }
  if (player.avatarUrl) {
    return player.avatarUrl;
  }
  const coverCardId = player.decks.find((deck) => deck.coverCardId)?.coverCardId;
  return (coverCardId && cardImageUrls(coverCardId)[0]) || SITE_IMAGE_PATH;
}
