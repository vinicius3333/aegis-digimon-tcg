import { describe, expect, it } from "vitest";
import { Room } from "colyseus";
import { Decoder, type Encoder } from "@colyseus/schema";
import { CardInstance } from "@aegis/shared/schema/CardInstance";
import { GameState } from "@aegis/shared/schema/GameState";
import { Permanent } from "@aegis/shared/schema/Permanent";
import { PlayerState } from "@aegis/shared/schema/PlayerState";
import { replaceStateContinuingRefIds } from "#api/rooms/replaceStateContinuingRefIds";

function permanent(permanentId: string): Permanent {
  const created = new Permanent();
  created.permanentId = permanentId;
  created.topCard = Object.assign(new CardInstance(), { instanceId: `${permanentId}-top` });
  return created;
}

function matchState({ battling, raising }: { battling?: string; raising?: string }): GameState {
  const state = new GameState();
  for (const seat of [0, 1] as const) state.players.push(Object.assign(new PlayerState(), { seat }));
  if (battling) state.players[1]!.battleArea.push(permanent(battling));
  if (raising) state.players[0]!.breeding = permanent(raising);
  return state;
}

function encoderOf(room: Room): Encoder {
  return (Reflect.get(room, "_serializer") as { encoder: Encoder }).encoder;
}

function connectedRoom(): { room: Room; decoder: Decoder<GameState> } {
  const room = new Room();
  (room as unknown as { __init(): void }).__init();
  room.setState(matchState({ battling: "agumon" }));
  const decoder = new Decoder(new GameState());
  decoder.decode(encoderOf(room).encodeAll());
  encoderOf(room).discardChanges();
  return { room, decoder };
}

describe("replacing room state after a rebuild", () => {
  it("lets a client that kept the previous state decode the rebuilt breeding area", () => {
    const { room, decoder } = connectedRoom();

    replaceStateContinuingRefIds({ room, state: matchState({ raising: "koromon" }) });

    expect(() => decoder.decode(encoderOf(room).encodeAll())).not.toThrow();
    expect(decoder.state.players[0]?.breeding?.topCard.instanceId).toBe("koromon-top");
  });

  it("keeps the rebuilt state decodable by a fresh client and its later changes unique", () => {
    const { room } = connectedRoom();
    const rebuilt = matchState({ raising: "koromon" });
    replaceStateContinuingRefIds({ room, state: rebuilt });
    const fresh = new Decoder(new GameState());
    fresh.decode(encoderOf(room).encodeAll());
    encoderOf(room).discardChanges();

    rebuilt.players[1]!.battleArea.push(permanent("gabumon"));
    fresh.decode(encoderOf(room).encode());

    expect(fresh.state.players[0]?.breeding?.topCard.instanceId).toBe("koromon-top");
    expect(fresh.state.players[1]?.battleArea.map((entry) => entry.permanentId)).toEqual(["gabumon"]);
  });
});
