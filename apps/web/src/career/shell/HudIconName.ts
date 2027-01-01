import type { Perk } from "@aegis/shared/roguelike/Perk";
import type { hudGlyphs } from "@/career/shell/hudGlyphs";

export type HudIconName =
  | keyof typeof hudGlyphs
  | `perk-${Perk}`
  | "alert"
  | "arena"
  | "back"
  | "bits"
  | "booster"
  | "card"
  | "check"
  | "data"
  | "decks"
  | "filter"
  | "gift"
  | "goal"
  | "goal-empty"
  | "home"
  | "info"
  | "lab"
  | "list"
  | "lock"
  | "map"
  | "menu"
  | "missions"
  | "moon"
  | "search"
  | "shop"
  | "sun"
  | "trash"
  | "trophy";
