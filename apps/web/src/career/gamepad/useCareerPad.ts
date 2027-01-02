import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { careerPadDevice } from "@/career/gamepad/careerPadDevice";
import { createCareerPadController } from "@/career/gamepad/createCareerPadController";
import { isNativeArrowKey } from "@/career/gamepad/isNativeArrowKey";
import { PadPulse } from "@/career/gamepad/PadPulse";
import { vibrateCareerPad } from "@/career/gamepad/vibrateCareerPad";
import { ArenaInputCommand } from "@/game/input/ArenaInputCommand";
import { ArenaInputDevice } from "@/game/input/ArenaInputDevice";
import { arenaInputPreference } from "@/game/input/arenaInputPreference";
import { getArenaGamepadLayout } from "@/game/input/getArenaGamepadLayout";
import { sentInputKeys } from "@/game/input/sentInputKeys";
import { startInputLoop } from "@/game/input/startInputLoop";

const SCROLL_PIXELS_PER_MS = 1.1;

const arrowCommands: Partial<Record<string, ArenaInputCommand>> = {
  ArrowUp: ArenaInputCommand.UP.value,
  ArrowDown: ArenaInputCommand.DOWN.value,
  ArrowLeft: ArenaInputCommand.LEFT.value,
  ArrowRight: ArenaInputCommand.RIGHT.value,
};

type Controller = ReturnType<typeof createCareerPadController>;

type PadActions = ReturnType<Controller["getActions"]>;

type Params = {
  root: RefObject<HTMLElement | null>;
  place: string;
  onConnect: (isConnected: boolean) => void;
};

function isSameActions(first: PadActions, second: PadActions): boolean {
  const keys = new Set([...Object.keys(first), ...Object.keys(second)]) as Set<keyof PadActions>;
  return [...keys].every((key) => first[key] === second[key]);
}

export function useCareerPad({ root, place, onConnect }: Params) {
  const { device, layout } = careerPadDevice.useActive();
  const [actions, setActions] = useState<PadActions>({});
  const connect = useRef(onConnect);
  connect.current = onConnect;
  const controller = useMemo(
    () =>
      createCareerPadController({
        getRoot: () => root.current,
        onMain: () => vibrateCareerPad(PadPulse.CONFIRM.value),
      }),
    [root],
  );

  useEffect(() => {
    function update() {
      const next = controller.getActions();
      setActions((current) => (isSameActions(current, next) ? current : next));
    }

    function takeGamepad(nextLayout: ReturnType<typeof getArenaGamepadLayout>) {
      arenaInputPreference.startWithGamepad();
      careerPadDevice.set({ device: ArenaInputDevice.GAMEPAD.value, layout: nextLayout });
    }

    const loop = startInputLoop({
      attributes: ["hidden", "inert", "aria-hidden", "aria-disabled", "disabled", "data-main", "data-pad"],
      onCommand: (command, nextLayout) => {
        takeGamepad(nextLayout);
        controller.handle(command);
        update();
      },
      onScroll: ({ x, y, elapsed }) => {
        const speed = SCROLL_PIXELS_PER_MS * elapsed;
        controller.scroll({ x: x * speed, y: y * speed });
      },
      onChange: () => {
        controller.refresh();
        update();
      },
    });

    function onKeyDown(event: KeyboardEvent) {
      if (sentInputKeys.has(event) || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      loop.resume();
      if (event.key === "Tab") {
        careerPadDevice.set({ device: ArenaInputDevice.KEYBOARD.value });
        controller.follow();
        return;
      }
      const command = arrowCommands[event.key];
      if (!command || isNativeArrowKey(event) || !controller.hasTargets()) {
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      careerPadDevice.set({ device: ArenaInputDevice.KEYBOARD.value });
      controller.handle(command);
      update();
    }

    function onFocusIn() {
      controller.refresh();
      update();
    }

    function onPointer(event: PointerEvent) {
      const isStill = event.type === "pointermove" && event.movementX === 0 && event.movementY === 0;
      if (!isStill && careerPadDevice.get().device) {
        loop.resume();
        controller.release();
        careerPadDevice.set({ device: undefined });
        update();
      }
    }

    function onGamepad(event: GamepadEvent) {
      const isConnected = event.type === "gamepadconnected";
      if (isConnected) {
        takeGamepad(getArenaGamepadLayout(event.gamepad.id));
        controller.wake();
      } else if (careerPadDevice.get().device === ArenaInputDevice.GAMEPAD.value) {
        controller.release();
        careerPadDevice.set({ device: undefined });
      }
      update();
      connect.current(isConnected);
    }

    window.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("focusin", onFocusIn);
    window.addEventListener("pointerdown", onPointer, true);
    window.addEventListener("pointermove", onPointer, true);
    window.addEventListener("gamepadconnected", onGamepad);
    window.addEventListener("gamepaddisconnected", onGamepad);
    if (careerPadDevice.get().device) {
      controller.wake();
      update();
    }
    return () => {
      loop.stop();
      controller.release();
      window.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("pointerdown", onPointer, true);
      window.removeEventListener("pointermove", onPointer, true);
      window.removeEventListener("gamepadconnected", onGamepad);
      window.removeEventListener("gamepaddisconnected", onGamepad);
    };
  }, [controller]);

  useEffect(() => {
    controller.arrive(place);
  }, [controller, place]);

  return { device, layout, actions, getCurrent: controller.getCurrent };
}
