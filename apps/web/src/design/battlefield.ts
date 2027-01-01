/* Player-selectable board backdrop. The art lives in `public/battlefield/` as
   WebP and is painted underneath the board; every option ships with its own
   scrim because the pieces on top are light-surfaced and their contrast must not
   depend on the art. A scrim is layered *above* the image in the same
   `background-image` stack, so the same board renders legibly on a bone-white
   marble arena and on a near-black sanctum floor. */

import { useSyncExternalStore, type CSSProperties } from "react";
import { useMediaQuery } from "./useMediaQuery";

const STORAGE_KEY = "aegis.battlefield";
const CUSTOM_IMAGE_KEY = "aegis.battlefield.custom";
const CUSTOM_POSITION_KEY = "aegis.battlefield.custom-position";

/** The original plain board surface, available as an explicit player choice. */
const CLASSIC_SURFACE = "radial-gradient(120% 80% at 50% 50%, var(--ds-sheet), var(--ds-paper))";

export interface Battlefield {
  id: string;
  label: string;
  /** Undefined for the plain-gradient option, which paints no art. */
  src?: string;
  /** Recomposition of the desktop art for the portrait arena layout. */
  portraitSrc?: string;
  /** CSS gradient layered over `src` to hold the board's contrast budget. */
  scrim?: string;
  position?: string;
}

/** The original plain-gradient option. */
export const CLASSIC_BATTLEFIELD: Battlefield = {
  id: "classic",
  label: "Classic",
};

/** Default for fresh preferences and selections that are no longer available. */
export const DEFAULT_BATTLEFIELD: Battlefield = {
  id: "tropical",
  label: "Tropical Arena",
  src: "/battlefield/aegis-arena-tropical.webp",
  portraitSrc: "/battlefield/aegis-arena-tropical-portrait.webp",
  scrim: "linear-gradient(rgba(32,24,18,0.06), rgba(32,24,18,0.06))",
};

export const BATTLEFIELDS: readonly Battlefield[] = [
  CLASSIC_BATTLEFIELD,
  DEFAULT_BATTLEFIELD,
  {
    id: "sanctum",
    label: "Sanctum",
    src: "/battlefield/aegis-arena-sanctum.webp",
    portraitSrc: "/battlefield/aegis-arena-sanctum-portrait.webp",
    scrim: "radial-gradient(120% 80% at 50% 50%, rgba(12,14,24,0.30), rgba(12,14,24,0.68))",
  },
  {
    id: "skyfall",
    label: "Skyfall",
    src: "/battlefield/aegis-arena-skyfall.webp",
    portraitSrc: "/battlefield/aegis-arena-skyfall-portrait.webp",
    scrim: "radial-gradient(120% 80% at 50% 50%, rgba(248,246,242,0.62), rgba(248,246,242,0.40))",
  },
  {
    id: "nexus",
    label: "Nexus",
    src: "/battlefield/aegis-arena-nexus.webp",
    portraitSrc: "/battlefield/aegis-arena-nexus-portrait.webp",
    scrim: "radial-gradient(120% 80% at 50% 50%, rgba(8,16,26,0.42), rgba(8,16,26,0.72))",
  },
  {
    id: "stone",
    label: "Stone",
    src: "/battlefield/aegis-arena-stone.webp",
    portraitSrc: "/battlefield/aegis-arena-stone-portrait.webp",
    scrim: "radial-gradient(120% 80% at 50% 50%, rgba(250,249,247,0.55), rgba(250,249,247,0.30))",
  },
  {
    id: "void",
    label: "Void",
    src: "/battlefield/aegis-arena-void.webp",
    portraitSrc: "/battlefield/aegis-arena-void-portrait.webp",
    scrim: "radial-gradient(120% 80% at 50% 50%, rgba(10,12,20,0.30), rgba(10,12,20,0.60))",
  },
  {
    id: "cloth",
    label: "Playmat",
    src: "/battlefield/aegis-arena-cloth.webp",
    portraitSrc: "/battlefield/aegis-arena-cloth-portrait.webp",
    scrim: "radial-gradient(120% 80% at 50% 50%, rgba(250,249,247,0.52), rgba(250,249,247,0.28))",
  },
  {
    id: "digital-island",
    label: "Digital Island",
    src: "/battlefield/aegis-arena-digital-island.jpg",
    portraitSrc: "/battlefield/aegis-arena-digital-island-portrait.jpg",
    scrim: "radial-gradient(120% 80% at 50% 50%, rgba(8,16,26,0.22), rgba(8,16,26,0.48))",
  },
  {
    id: "egg-village",
    label: "Egg Village",
    src: "/battlefield/aegis-arena-egg-village.jpg",
    portraitSrc: "/battlefield/aegis-arena-egg-village-portrait.jpg",
    scrim: "radial-gradient(120% 80% at 50% 50%, rgba(8,16,26,0.22), rgba(8,16,26,0.48))",
  },
  {
    id: "data-sea",
    label: "Data Sea",
    src: "/battlefield/aegis-arena-data-sea.jpg",
    portraitSrc: "/battlefield/aegis-arena-data-sea-portrait.jpg",
    scrim: "radial-gradient(120% 80% at 50% 50%, rgba(8,16,26,0.26), rgba(8,16,26,0.56))",
  },
  {
    id: "server-canyon",
    label: "Server Canyon",
    src: "/battlefield/aegis-arena-server-canyon.jpg",
    portraitSrc: "/battlefield/aegis-arena-server-canyon-portrait.jpg",
    scrim: "radial-gradient(120% 80% at 50% 50%, rgba(8,16,26,0.26), rgba(8,16,26,0.56))",
  },
  {
    id: "dark-network",
    label: "Dark Network",
    src: "/battlefield/aegis-arena-dark-network.jpg",
    portraitSrc: "/battlefield/aegis-arena-dark-network-portrait.jpg",
    scrim: "radial-gradient(120% 80% at 50% 50%, rgba(10,12,20,0.18), rgba(10,12,20,0.42))",
  },
  {
    id: "data-plaza",
    label: "Data Plaza",
    src: "/battlefield/aegis-arena-data-plaza.jpg",
    portraitSrc: "/battlefield/aegis-arena-data-plaza-portrait.jpg",
    scrim: "radial-gradient(120% 80% at 50% 50%, rgba(8,16,26,0.24), rgba(8,16,26,0.52))",
  },
  {
    id: "panorama-plains",
    label: "Panorama Plains",
    src: "/battlefield/aegis-arena-panorama-plains.jpg",
    portraitSrc: "/battlefield/aegis-arena-panorama-plains-portrait.jpg",
    scrim: "radial-gradient(120% 80% at 50% 50%, rgba(8,16,26,0.28), rgba(8,16,26,0.56))",
  },
  {
    id: "jungle-cove",
    label: "Jungle Cove",
    src: "/battlefield/aegis-arena-jungle-cove.jpg",
    portraitSrc: "/battlefield/aegis-arena-jungle-cove-portrait.jpg",
    scrim: "radial-gradient(120% 80% at 50% 50%, rgba(8,16,26,0.28), rgba(8,16,26,0.56))",
  },
  {
    id: "pipe-lake",
    label: "Pipe Lake",
    src: "/battlefield/aegis-arena-pipe-lake.jpg",
    portraitSrc: "/battlefield/aegis-arena-pipe-lake-portrait.jpg",
    scrim: "radial-gradient(120% 80% at 50% 50%, rgba(8,16,26,0.24), rgba(8,16,26,0.52))",
  },
  {
    id: "cyber-hub",
    label: "Cyber Hub",
    src: "/battlefield/aegis-arena-cyber-hub.jpg",
    portraitSrc: "/battlefield/aegis-arena-cyber-hub-portrait.jpg",
    scrim: "radial-gradient(120% 80% at 50% 50%, rgba(10,12,20,0.26), rgba(10,12,20,0.50))",
  },
  {
    id: "wire-woods",
    label: "Wire Woods",
    src: "/battlefield/aegis-arena-wire-woods.jpg",
    portraitSrc: "/battlefield/aegis-arena-wire-woods-portrait.jpg",
    scrim: "radial-gradient(120% 80% at 50% 50%, rgba(8,16,26,0.28), rgba(8,16,26,0.56))",
  },
];

const DEFAULT_ID = DEFAULT_BATTLEFIELD.id;

/** The image the player uploaded, kept as a data URL on this device only. */
export const CUSTOM_BATTLEFIELD_ID = "custom";

const CUSTOM_SCRIM = "radial-gradient(120% 80% at 50% 50%, rgba(12,14,24,0.28), rgba(12,14,24,0.62))";

const CUSTOM_IMAGE_MAX_EDGE = 1920;

/** Picks a different scene for every match instead of one fixed battlefield. */
export const RANDOM_BATTLEFIELD_ID = "random";

/** Every scene with art; the plain gradient and the uploaded image are explicit choices only. */
export const RANDOM_BATTLEFIELD_POOL: readonly Battlefield[] = BATTLEFIELDS.filter((field) => field.src);

/** Stands in for a match id on boards that have none yet (connecting, waiting for an opponent). */
const PAGE_MATCH_KEY = Math.random().toString(36);

function hashKey(key: string): number {
  let hash = 2166136261;
  for (let index = 0; index < key.length; index += 1) {
    hash ^= key.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * The scene a random battlefield shows for one match. Derived from the match id, so a
 * reconnect or a remount keeps the same scene for the rest of that match.
 */
export function randomBattlefieldFor(matchKey: string | undefined): Battlefield {
  return RANDOM_BATTLEFIELD_POOL[hashKey(matchKey ?? PAGE_MATCH_KEY) % RANDOM_BATTLEFIELD_POOL.length]!;
}

/** Scales the picked file down before it goes into localStorage as a data URL. */
export async function toStorableDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, CUSTOM_IMAGE_MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas unavailable");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const webp = canvas.toDataURL("image/webp", 0.82);
  // Safari cannot encode WebP and silently returns a lossless PNG several times larger.
  return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.82);
}

const listeners = new Set<() => void>();

function readCustomSrc(): string | undefined {
  try {
    return localStorage.getItem(CUSTOM_IMAGE_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

let customSrc = readCustomSrc();

export interface BattlefieldPosition {
  x: number;
  y: number;
}

const CENTERED_POSITION: BattlefieldPosition = { x: 50, y: 50 };

function clampPercent(value: number): number {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : 50;
}

function readCustomPosition(): BattlefieldPosition {
  try {
    const [x, y] = (localStorage.getItem(CUSTOM_POSITION_KEY) ?? "").split(" ").map(Number);
    return x === undefined || y === undefined || Number.isNaN(x) || Number.isNaN(y)
      ? CENTERED_POSITION
      : { x: clampPercent(x), y: clampPercent(y) };
  } catch {
    return CENTERED_POSITION;
  }
}

let customPosition = readCustomPosition();

function writeCustomPosition(position: BattlefieldPosition): void {
  customPosition = { x: clampPercent(position.x), y: clampPercent(position.y) };
  try {
    localStorage.setItem(CUSTOM_POSITION_KEY, `${customPosition.x} ${customPosition.y}`);
  } catch {}
}

export function getCustomBattlefieldPosition(): BattlefieldPosition {
  return customPosition;
}

export function setCustomBattlefieldPosition(position: BattlefieldPosition): void {
  writeCustomPosition(position);
  for (const listener of listeners) listener();
}

export function getCustomBattlefieldSrc(): string | undefined {
  return customSrc;
}

function knownId(id: string | null): boolean {
  if (id === CUSTOM_BATTLEFIELD_ID) return Boolean(customSrc);
  if (id === RANDOM_BATTLEFIELD_ID) return true;
  return BATTLEFIELDS.some((b) => b.id === id);
}

function readId(): string | undefined {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw !== null && knownId(raw) ? raw : undefined;
  } catch {
    return undefined;
  }
}

let currentId = readId();

export function getBattlefieldId(): string {
  return currentId ?? DEFAULT_ID;
}

export function setBattlefieldId(id: string): void {
  if (!knownId(id)) return;
  currentId = id;
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Preference is cosmetic; a blocked storage still applies for this session.
  }
  for (const listener of listeners) listener();
}

/** Stores the uploaded image and selects it. Throws when storage rejects it. */
export function setCustomBattlefield(dataUrl: string): void {
  localStorage.setItem(CUSTOM_IMAGE_KEY, dataUrl);
  customSrc = dataUrl;
  writeCustomPosition(CENTERED_POSITION);
  currentId = CUSTOM_BATTLEFIELD_ID;
  try {
    localStorage.setItem(STORAGE_KEY, CUSTOM_BATTLEFIELD_ID);
  } catch {
    // Preference is cosmetic; a blocked storage still applies for this session.
  }
  for (const listener of listeners) listener();
}

export function clearCustomBattlefield(): void {
  try {
    localStorage.removeItem(CUSTOM_IMAGE_KEY);
    localStorage.removeItem(CUSTOM_POSITION_KEY);
  } catch {
    // Nothing to clean up when storage is blocked.
  }
  customSrc = undefined;
  customPosition = CENTERED_POSITION;
  if (currentId === CUSTOM_BATTLEFIELD_ID) setBattlefieldId(DEFAULT_ID);
  else for (const listener of listeners) listener();
}

export function subscribeBattlefield(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function battlefieldById(id: string): Battlefield {
  if (id === CUSTOM_BATTLEFIELD_ID && customSrc) {
    return {
      id,
      label: "Custom",
      src: customSrc,
      scrim: CUSTOM_SCRIM,
      position: `${customPosition.x}% ${customPosition.y}%`,
    };
  }
  return BATTLEFIELDS.find((b) => b.id === id) ?? DEFAULT_BATTLEFIELD;
}

/** The scene to paint for a selection, resolving the random choice for one match. */
export function resolveBattlefield(id: string, matchKey?: string): Battlefield {
  return id === RANDOM_BATTLEFIELD_ID ? randomBattlefieldFor(matchKey) : battlefieldById(id);
}

/** Board-surface style for a battlefield: scrim over art, or the plain gradient. */
export function battlefieldStyle(id: string, portrait = false, matchKey?: string): CSSProperties {
  const field = resolveBattlefield(id, matchKey);
  const src = portrait ? (field.portraitSrc ?? field.src) : field.src;
  return {
    backgroundImage: src ? `${field.scrim}, url("${src}")` : CLASSIC_SURFACE,
    backgroundSize: "cover",
    backgroundPosition: field.position ?? "center",
  };
}

/** The selected battlefield id, re-rendering when the choice changes. */
export function useBattlefieldId(fallbackId = DEFAULT_ID): string {
  return useSyncExternalStore(
    subscribeBattlefield,
    () => currentId ?? fallbackId,
    () => fallbackId,
  );
}

/** The uploaded image, re-rendering when it is added or removed. */
export function useCustomBattlefieldSrc(): string | undefined {
  return useSyncExternalStore(subscribeBattlefield, getCustomBattlefieldSrc, () => undefined);
}

export function useCustomBattlefieldPosition(): BattlefieldPosition {
  return useSyncExternalStore(subscribeBattlefield, getCustomBattlefieldPosition, () => CENTERED_POSITION);
}

/** The selected battlefield's board style, re-rendering when the choice changes. */
export function useBattlefieldStyle(): CSSProperties {
  const id = useBattlefieldId();
  useCustomBattlefieldPosition();
  const portrait = useMediaQuery("(max-width: 1023px) and (orientation: portrait)");
  return battlefieldStyle(id, portrait);
}
