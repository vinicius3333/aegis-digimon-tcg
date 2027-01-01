import { createArenaGamepadInput } from "@/game/input/createArenaGamepadInput";

type Params = Parameters<typeof createArenaGamepadInput>[0] & {
  attributes: string[];
  onChange: () => void;
};

type InputLoop = { resume: () => void; rearm: () => void; stop: () => void };

const running: symbol[] = [];

export function startInputLoop({ attributes, onCommand, onScroll, onChange }: Params): InputLoop {
  const own = Symbol("input loop");
  running.push(own);
  const gamepad = createArenaGamepadInput({ onCommand, onScroll });
  let suspended = document.hidden;
  let changed = false;
  let frame = 0;

  function onBlur() {
    suspended = true;
    gamepad.reset();
  }

  function onFocus() {
    suspended = document.hidden;
    gamepad.reset();
  }

  function onVisibilityChange() {
    if (document.hidden) {
      onBlur();
    } else {
      onFocus();
    }
  }

  function pollGamepads(now: number) {
    if (running.at(-1) !== own) {
      gamepad.reset();
    } else if (typeof navigator.getGamepads === "function") {
      gamepad.poll({ gamepads: navigator.getGamepads(), now });
    }
  }

  function tick(now: number) {
    if (!suspended) {
      if (changed) {
        changed = false;
        onChange();
      }
      pollGamepads(now);
    }
    frame = requestAnimationFrame(tick);
  }

  const observer = new MutationObserver(() => {
    changed = true;
  });
  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: attributes });
  frame = requestAnimationFrame(tick);
  window.addEventListener("blur", onBlur);
  window.addEventListener("focus", onFocus);
  window.addEventListener("gamepaddisconnected", gamepad.reset);
  document.addEventListener("visibilitychange", onVisibilityChange);

  return {
    resume() {
      suspended = document.hidden;
    },
    rearm: gamepad.reset,
    stop() {
      running.splice(running.indexOf(own), 1);
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("gamepaddisconnected", gamepad.reset);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    },
  };
}
