import { afterEach, beforeEach, expect, it } from "vitest";
import { CareerStarter } from "@aegis/shared/career/CareerStarter";
import { ROOM_TYPE_CAREER_PRIVATE, ROOM_TYPE_PRIVATE } from "@aegis/shared/protocol/messages";
import { CareerStore } from "#api/career/CareerStore";
import { startCustomRooms, type CustomRoomsServer } from "#api/rooms/customMatch/startCustomRooms.fixture";
import { resolveSocialInviteRoom } from "#api/social/resolveSocialInviteRoom";

let rooms: CustomRoomsServer;

beforeEach(async () => {
  rooms = await startCustomRooms();
});

afterEach(() => rooms.close());

async function createPlayer(name: string) {
  const user = await rooms.cards.createUser(name);
  const career = new CareerStore(rooms.cards.accounts);
  await career.start({ accountId: user.id, starter: CareerStarter.AGUMON.value });
  const { profile } = await career.getState(user.id);
  return { user, careerDeckId: profile!.collection.decks[0]!.id };
}

it("opens a Career room by code whatever mode the client asks for", async () => {
  const host = await createPlayer("Host");
  const guest = await createPlayer("Guest");
  const forged = { careerPrivateRoom: false, private: false, customRoom: true, botRoom: true, betaBattleRoom: true };
  const { room, roomId } = await rooms.join({
    roomType: ROOM_TYPE_CAREER_PRIVATE,
    method: "create",
    user: host.user,
    options: { ...forged, careerDeckId: host.careerDeckId, format: "BT5" },
  });
  const { roomCode } = room.state;
  const lookup = await rooms.post("/room/lookup", { roomCode });
  expect(await lookup.json()).toMatchObject({ roomId, isCareer: true, format: "standard", unlimited: false });
  expect(await resolveSocialInviteRoom(roomCode)).toMatchObject({
    isCareer: true,
    waiting: true,
    hostAccountId: host.user.id,
  });
  const entry = { roomType: roomId, method: "joinById", user: guest.user };
  await expect(rooms.join({ ...entry, options: { roomCode } })).rejects.toThrow("onAuth failed");
  await rooms.join({ ...entry, options: { roomCode, careerDeckId: guest.careerDeckId } });
  expect(room.state.players.map(({ displayName }) => displayName)).toEqual(["Host", "Guest"]);
});

it("does not call another private room a Career room", async () => {
  const { user } = await createPlayer("Host");
  const { room, roomId } = await rooms.join({
    roomType: ROOM_TYPE_PRIVATE,
    method: "create",
    user,
    options: { careerPrivateRoom: true },
  });
  const lookup = await rooms.post("/room/lookup", { roomCode: room.state.roomCode });
  const rules = await lookup.json();
  expect(rules).toMatchObject({ roomId });
  expect(rules).not.toHaveProperty("isCareer");
});
