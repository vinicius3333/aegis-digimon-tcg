import { Schema, type } from "@colyseus/schema";
import { Perk } from "#shared/roguelike/Perk";
import type { Seat } from "./enums.js";

export class ActivePerk extends Schema {
  @type("string") perk: Perk = Perk.ASSAULT.value;
  @type("uint8") seat: Seat = 0;
}
