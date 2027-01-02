import { ArraySchema, Schema, type } from "@colyseus/schema";
import { ActivePerk } from "./ActivePerk.js";
import { MatchStake } from "#shared/roguelike/MatchStake";
import type { Perk } from "#shared/roguelike/Perk";

export class PerkMatchState extends Schema {
  @type([ActivePerk]) active = new ArraySchema<ActivePerk>();
  @type(["uint8"]) comebackDrafts = new ArraySchema<number>(0, 0);
  @type("string") stake: MatchStake = MatchStake.FULL.value;
  @type("string") anomaly: Perk | "" = "";
}
