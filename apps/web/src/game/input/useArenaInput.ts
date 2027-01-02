import { isArenaNativeInputTarget } from "@/game/input/isArenaNativeInputTarget";
import { careerPadDevice } from "@/career/gamepad/careerPadDevice";
import { ArenaInputDevice } from "@/game/input/ArenaInputDevice";
import { isArenaTypingTarget } from "@/game/input/isArenaTypingTarget";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { ArenaInputCommand } from "@/game/input/ArenaInputCommand";
import { createArenaInputController } from "@/game/input/createArenaInputController";
import { sentInputKeys } from "@/game/input/sentInputKeys";
import { startInputLoop } from "@/game/input/startInputLoop";
import { getArenaKeyboardCommand } from "@/game/input/getArenaKeyboardCommand";
import type { getArenaGamepadLayout } from "@/game/input/getArenaGamepadLayout";

type Params = {
  root: RefObject<HTMLElement | null>;
  onCancel: () => void;
  onGamepadInput: () => void;
};

export function useArenaInput({ root, onCancel, onGamepadInput }: Params) {
  const [device, setDevice] = useState<ArenaInputDevice>();
  const [layout, setLayout] = useState<ReturnType<typeof getArenaGamepadLayout>>();
  const [hints, setHints] = useState({ inSurface: false, canCancel: false, canInspect: false, reordering: false });
  const cancel = useRef(onCancel);
  cancel.current = onCancel;
  const gamepadInput = useRef(onGamepadInput);
  gamepadInput.current = onGamepadInput;
  const controllerRef = useRef<ReturnType<typeof createArenaInputController>>(undefined);
  const getPrompts = useCallback(() => controllerRef.current?.getPrompts() ?? [], []);
  useEffect(() => {
    const controller = createArenaInputController({ getRoot: () => root.current, onCancel: () => cancel.current() });
    controllerRef.current = controller;
    function updateHints() {
      const next = controller.getHints();
      setHints((current) =>
        current.inSurface === next.inSurface &&
        current.canCancel === next.canCancel &&
        current.canInspect === next.canInspect &&
        current.reordering === next.reordering
          ? current
          : next,
      );
    }
    function showGamepad(padLayout: ReturnType<typeof getArenaGamepadLayout>) {
      setDevice(ArenaInputDevice.GAMEPAD.value);
      setLayout(padLayout);
      careerPadDevice.set({ device: ArenaInputDevice.GAMEPAD.value, layout: padLayout });
    }
    const last = careerPadDevice.get();
    if (last.device === ArenaInputDevice.GAMEPAD.value) {
      showGamepad(last.layout);
      controller.activate();
      updateHints();
    }
    const loop = startInputLoop({
      attributes: ["hidden", "aria-hidden", "aria-disabled", "disabled", "data-arena-suggested"],
      onCommand: (command, padLayout) => {
        showGamepad(padLayout);
        gamepadInput.current();
        controller.handle(command);
        updateHints();
      },
      onChange: () => {
        controller.refresh();
        updateHints();
      },
    });
    function onKeyDown(event: KeyboardEvent) {
      if (
        sentInputKeys.has(event) ||
        event.defaultPrevented ||
        isArenaTypingTarget(event.target) ||
        isArenaNativeInputTarget(event.target)
      ) {
        return;
      }
      loop.resume();
      const command = getArenaKeyboardCommand(event);
      if (!command || !controller.hasTargets()) {
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      const repeatable = [
        ArenaInputCommand.UP.value,
        ArenaInputCommand.DOWN.value,
        ArenaInputCommand.LEFT.value,
        ArenaInputCommand.RIGHT.value,
        ArenaInputCommand.SCROLL_UP.value,
        ArenaInputCommand.SCROLL_DOWN.value,
      ];
      if (event.repeat && !repeatable.some((entry) => entry === command)) {
        return;
      }
      setDevice(ArenaInputDevice.KEYBOARD.value);
      careerPadDevice.set({ device: ArenaInputDevice.KEYBOARD.value });
      controller.handle(command);
      updateHints();
    }
    function stopForwarded(event: KeyboardEvent) {
      if (sentInputKeys.has(event)) {
        event.stopImmediatePropagation();
      }
    }
    function onPointerDown() {
      loop.resume();
      controller.deactivate();
      setDevice(undefined);
      careerPadDevice.set({ device: undefined });
    }
    window.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("keydown", stopForwarded);
    window.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      controllerRef.current = undefined;
      controller.deactivate();
      loop.stop();
      window.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("keydown", stopForwarded);
      window.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [root]);
  return { device, layout, getPrompts, ...hints };
}
