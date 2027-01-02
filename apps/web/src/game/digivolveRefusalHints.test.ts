import { CardInstance } from "@aegis/shared/schema/CardInstance";
import { GameState } from "@aegis/shared/schema/GameState";
import { Permanent } from "@aegis/shared/schema/Permanent";
import { PlayerState } from "@aegis/shared/schema/PlayerState";
import { expect, it, vi } from "vitest";
import { translator } from "@/i18n/translator";
import { boardActions } from "@/game/screen/boardActions";
import { DragKind } from "@/game/screen/enums";

vi.mock("@/game/screen/dropZones", () => ({ dropZoneAt: () => ({ target: "perm-you", id: "base" }) }));

const greenLevelSix = "EX13-043";
const colorChanged = "An effect changed this card's color to Red, so that card can't digivolve here";
const cannotDigivolve = "That card can't digivolve here";

type CreateBoardParams = { baseCardId: string; colors: string[]; blocked?: boolean };

function createBoard({ baseCardId, colors, blocked = false }: CreateBoardParams) {
  const viewer = new PlayerState();
  const base = new Permanent();
  base.permanentId = "base";
  base.topCard = Object.assign(new CardInstance(), { cardId: baseCardId, instanceId: "base-top" });
  base.originalColorsOverride.push(...colors);
  viewer.battleArea.push(base);
  const ping = vi.fn<(message: string) => void>();
  const playCard = vi.fn<(instanceId: string, confirmDrop?: boolean) => void>();
  const actions = boardActions({
    state: new GameState(),
    shownState: new GameState(),
    viewer,
    room: undefined,
    t: translator("en"),
    handEntries: [],
    handSel: "evolution",
    selPerm: null,
    selCardId: greenLevelSix,
    linkSel: null,
    vortexMode: false,
    isMyTurn: true,
    mainActionBlocked: blocked,
    breedingActionsOpen: false,
    permanentRefs: { current: {} },
    ping,
    playGameCue: vi.fn<() => void>(),
    selection: {
      clearSel: vi.fn<() => void>(),
      setHandSel: vi.fn<() => void>(),
      setHandPreview: vi.fn<() => void>(),
      setSelPerm: vi.fn<() => void>(),
      setVortexMode: vi.fn<() => void>(),
      setLinkSel: vi.fn<() => void>(),
    },
    overlays: {
      setActionConfirm: vi.fn<() => void>(),
      setCardMenu: vi.fn<() => void>(),
      setStackView: vi.fn<() => void>(),
      setPicks: vi.fn<() => void>(),
      setDualPlay: vi.fn<() => void>(),
      setAssemblyPick: vi.fn<() => void>(),
      setDigiXrosPick: vi.fn<() => void>(),
      setEvoCostChoice: vi.fn<() => void>(),
    },
    setAppFusionChoice: vi.fn<() => void>(),
    playCard,
    attack: vi.fn<() => void>(),
    linkCard: vi.fn<() => void>(),
    digivolveWithChoice: vi.fn<() => void>(),
    digivolveTargetsOf: () => [],
    appFusionHostIdsOf: () => [],
    eligibleBase: () => false,
    linkTargetsOfPermanent: () => [],
  });
  return { actions, base, ping, playCard };
}

it.each([
  {
    situation: "its color was changed away from the requirement",
    baseCardId: "EX13-042",
    colors: ["Red"],
    message: colorChanged,
  },
  {
    situation: "its color was changed to one that still matches",
    baseCardId: "EX13-042",
    colors: ["Green"],
    message: cannotDigivolve,
  },
  { situation: "its printed color never matched", baseCardId: "BT1-009", colors: ["Red"], message: cannotDigivolve },
  { situation: "nothing changed its color", baseCardId: "BT1-009", colors: [], message: cannotDigivolve },
])("explains a tapped base that refuses the selected card when $situation", ({ baseCardId, colors, message }) => {
  const { actions, base, ping } = createBoard({ baseCardId, colors });
  actions.onYourPerm(base)?.();
  expect(ping.mock.calls).toEqual([[message]]);
});

it("stays silent while Main actions are blocked", () => {
  const { actions, base } = createBoard({ baseCardId: "EX13-042", colors: ["Red"], blocked: true });
  expect(actions.onYourPerm(base)).toBeUndefined();
});

it.each([
  { colors: ["Red"], messages: [[colorChanged]] },
  { colors: [], messages: [] },
])("names a changed color when a drop on the base becomes a normal play: $colors", ({ colors, messages }) => {
  const { actions, ping, playCard } = createBoard({ baseCardId: "EX13-042", colors });
  actions.handleDrop(
    {
      kind: DragKind.Play,
      instanceId: "evolution",
      cardId: greenLevelSix,
      started: true,
      index: 0,
      ox: 0,
      oy: 0,
      x: 0,
      y: 0,
    },
    0,
    0,
  );
  expect(ping.mock.calls).toEqual(messages);
  expect(playCard).toHaveBeenCalledExactlyOnceWith("evolution", true);
});
