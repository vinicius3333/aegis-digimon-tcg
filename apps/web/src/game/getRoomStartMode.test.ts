import {
  ROOM_TYPE_BETA,
  ROOM_TYPE_CAREER_LEAGUE,
  ROOM_TYPE_CAREER_PRIVATE,
  ROOM_TYPE_TOURNAMENT,
} from "@aegis/shared/protocol/messages";
import { expect, it } from "vitest";
import { getRoomStartMode } from "@/game/getRoomStartMode";

it("names the queue of a public room and leaves other rooms to the caller", () => {
  expect(getRoomStartMode({ roomName: ROOM_TYPE_BETA })).toBe("beta");
  expect(getRoomStartMode({ roomName: ROOM_TYPE_CAREER_LEAGUE })).toBe("careerLeague");
  expect(getRoomStartMode({ roomName: ROOM_TYPE_CAREER_PRIVATE })).toBe("private_host");
  expect(getRoomStartMode({ roomName: ROOM_TYPE_TOURNAMENT })).toBeUndefined();
  expect(getRoomStartMode({ roomName: undefined })).toBeUndefined();
});
