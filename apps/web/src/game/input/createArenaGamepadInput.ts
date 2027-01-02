import { ArenaInputCommand } from "@/game/input/ArenaInputCommand";
import { getArenaGamepadLayout } from "@/game/input/getArenaGamepadLayout";

type Layout = ReturnType<typeof getArenaGamepadLayout>;

type ScrollParams = { x: number; y: number; elapsed: number };

type Params = {
  onCommand: (command: ArenaInputCommand, layout: Layout) => void;
  onScroll?: (scroll: ScrollParams) => void;
};

type StickParams = { x: number; y: number };

type PollParams = { gamepads: readonly (Gamepad | null)[]; now: number };

const PRESS_TILT = 0.5;
const RELEASE_TILT = 0.35;
const SCROLL_TILT = 0.25;
const LONGEST_FRAME_MS = 50;

function getStickCommand({ x, y }: StickParams): ArenaInputCommand {
  if (Math.abs(x) > Math.abs(y)) {
    return x < 0 ? ArenaInputCommand.LEFT.value : ArenaInputCommand.RIGHT.value;
  }
  return y < 0 ? ArenaInputCommand.UP.value : ArenaInputCommand.DOWN.value;
}

function isPressed(pad: Gamepad): boolean {
  return pad.buttons.some((button) => button.pressed);
}

const directionButtons = [
  [12, ArenaInputCommand.UP.value],
  [13, ArenaInputCommand.DOWN.value],
  [14, ArenaInputCommand.LEFT.value],
  [15, ArenaInputCommand.RIGHT.value],
] as const;

function getButtonCommands(layout: Layout) {
  return [
    [layout.confirmButton, ArenaInputCommand.CONFIRM.value],
    [layout.cancelButton, ArenaInputCommand.CANCEL.value],
    [2, ArenaInputCommand.INSPECT.value],
    [3, ArenaInputCommand.TURN.value],
    [4, ArenaInputCommand.PREVIOUS_REGION.value],
    [5, ArenaInputCommand.NEXT_REGION.value],
    [9, ArenaInputCommand.MENU.value],
  ] as const;
}

export function createArenaGamepadInput({ onCommand, onScroll }: Params) {
  let activeIndex: number | undefined;
  let armed = false;
  let previous = new Set<ArenaInputCommand>();
  let lastPoll: number | undefined;
  const repeats = new Map<ArenaInputCommand, number>();

  function reset() {
    activeIndex = undefined;
    armed = false;
    lastPoll = undefined;
    previous.clear();
    repeats.clear();
  }

  function poll({ gamepads, now }: PollParams) {
    const standard = gamepads.filter((pad): pad is Gamepad => !!pad?.connected && pad.mapping === "standard");
    const active = standard.find((candidate) => candidate.index === activeIndex) ?? standard[0];
    const pad = active && isPressed(active) ? active : (standard.find(isPressed) ?? active);
    if (!pad) {
      reset();
      return;
    }
    if (pad.index !== activeIndex) {
      reset();
      activeIndex = pad.index;
    }
    const layout = getArenaGamepadLayout(pad.id);
    const buttonCommands = getButtonCommands(layout);
    const held = new Set<ArenaInputCommand>();
    for (const [index, command] of buttonCommands) {
      if (pad.buttons[index]?.pressed) {
        held.add(command);
      }
    }
    const x = pad.axes[0] ?? 0;
    const y = pad.axes[1] ?? 0;
    const tilted = getStickCommand({ x, y });
    if (Math.max(Math.abs(x), Math.abs(y)) > (previous.has(tilted) ? RELEASE_TILT : PRESS_TILT)) {
      held.add(tilted);
    }
    for (const [index, command] of directionButtons) {
      if (pad.buttons[index]?.pressed) {
        held.add(command);
      }
    }
    const scrollX = pad.axes[2] ?? 0;
    const scrollY = pad.axes[3] ?? 0;
    if (!onScroll && Math.abs(scrollY) > SCROLL_TILT) {
      held.add(scrollY < 0 ? ArenaInputCommand.SCROLL_UP.value : ArenaInputCommand.SCROLL_DOWN.value);
    }
    if (!armed) {
      armed = held.size === 0 && !isPressed(pad);
      return;
    }
    if (onScroll && Math.max(Math.abs(scrollX), Math.abs(scrollY)) > SCROLL_TILT) {
      onScroll({ x: scrollX, y: scrollY, elapsed: Math.min(LONGEST_FRAME_MS, now - (lastPoll ?? now)) });
    }
    lastPoll = now;
    for (const command of previous) {
      if (!held.has(command)) {
        repeats.delete(command);
      }
    }
    const actions = buttonCommands.map(([, command]) => command);
    const freshAction = actions.find((command) => held.has(command) && !previous.has(command));
    previous = new Set(held);
    if (freshAction) {
      for (const command of held) {
        repeats.set(command, now + 300);
      }
      onCommand(freshAction, layout);
      return;
    }
    for (const command of held) {
      if (actions.includes(command as (typeof actions)[number])) {
        continue;
      }
      const next = repeats.get(command);
      if (next === undefined || now >= next) {
        repeats.set(command, now + (next === undefined ? 300 : 100));
        onCommand(command, layout);
        break;
      }
    }
  }

  return { poll, reset };
}
