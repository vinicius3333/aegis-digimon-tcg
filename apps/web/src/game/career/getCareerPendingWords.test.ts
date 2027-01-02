import { ConnectionErrorCode } from "@aegis/shared/protocol/ConnectionErrorCode";
import { describe, expect, it } from "vitest";
import { getCareerMatchRoute } from "@/career/getCareerMatchRoute";
import { getCareerPendingWords } from "@/game/career/getCareerPendingWords";
import { en } from "@/i18n/en";
import type { Translate } from "@/i18n/translationTypes";

const t: Translate = (key, params = {}) =>
  Object.entries(params).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    en[key] as string,
  );

const idle = { error: undefined, hasBotFailed: false, isInviting: false, t };

describe("the words of a Career waiting screen", () => {
  it.each([
    [{ deckId: "deck", foeId: "agumon" }, "Back to Agumon", "fight"],
    [{ deckId: "deck", isFriendGame: true }, "Back to Friends", "friends"],
    [{ deckId: "deck", isRoguelike: true }, "Back to the Arena", "roguelike"],
  ])("names the page the exit opens for %o", (match, exit, section) => {
    expect(getCareerPendingWords({ ...idle, match }).exit).toBe(exit);
    expect(getCareerMatchRoute({ match }).section).toBe(section);
  });

  it("never sends a Career player to the lobby", () => {
    const match = { deckId: "deck", isFriendGame: true };
    for (const { value } of Object.values(ConnectionErrorCode)) {
      const { detail, cancel } = getCareerPendingWords({ ...idle, match, error: value });
      expect(`${detail} ${cancel}`).not.toMatch(/lobby/i);
    }
    expect(getCareerPendingWords({ ...idle, match, error: ConnectionErrorCode.ROOM_FULL.value }).detail).toMatch(
      /full/,
    );
  });

  it("explains a code that opens no room", () => {
    const match = { deckId: "deck", isFriendGame: true };
    expect(getCareerPendingWords({ ...idle, match, error: "room not found" })).toMatchObject({
      title: "Could not join the room",
      detail: "There is no open room with this code. Check it or ask for a new one.",
    });
  });

  it("says who was invited while the room waits", () => {
    const match = { deckId: "deck", isFriendGame: true, friendName: "Yamato" };
    expect(getCareerPendingWords({ ...idle, match, isInviting: true }).title).toBe("Invitation sent to Yamato");
    expect(getCareerPendingWords({ ...idle, match }).title).toBeUndefined();
  });
});
