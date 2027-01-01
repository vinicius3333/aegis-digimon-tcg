import { clipPadBox } from "@/career/gamepad/clipPadBox";
import { findNearestPadTarget } from "@/career/gamepad/findNearestPadTarget";
import { findPadDefault } from "@/career/gamepad/findPadDefault";
import { findPadDetails } from "@/career/gamepad/findPadDetails";
import { findPadElement } from "@/career/gamepad/findPadElement";
import { findPadStep } from "@/career/gamepad/findPadStep";
import { getPadIdentity } from "@/career/gamepad/getPadIdentity";
import { getPadSelector } from "@/career/gamepad/getPadSelector";
import { getPadShownBox } from "@/career/gamepad/getPadShownBox";
import { isPadChoice } from "@/career/gamepad/isPadChoice";
import { isPadMain } from "@/career/gamepad/isPadMain";
import { isPadTargetReachable } from "@/career/gamepad/isPadTargetReachable";
import { listPadScrollers } from "@/career/gamepad/listPadScrollers";
import { PadRole } from "@/career/gamepad/PadRole";
import { revealPadTarget } from "@/career/gamepad/revealPadTarget";
import { scrollPadArea } from "@/career/gamepad/scrollPadArea";
import { stepPadField } from "@/career/gamepad/stepPadField";
import { InputSurfaceEvent } from "@/design/InputSurfaceEvent";
import { ArenaInputCommand } from "@/game/input/ArenaInputCommand";
import { findDirectionalTarget } from "@/game/input/findDirectionalTarget";
import { findInputSurface } from "@/game/input/findInputSurface";
import { getInputTargetBox } from "@/game/input/getInputTargetBox";
import { isInputTargetUsable } from "@/game/input/isInputTargetUsable";
import { isInputTargetVisible } from "@/game/input/isInputTargetVisible";
import { listInputTargets } from "@/game/input/listInputTargets";
import { sendInputKey } from "@/game/input/sendInputKey";

const surfaceSelector = '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [data-arena-surface]';
const listSelector = '[role="listbox"]';
const pageSelector = "main, #aegis-main, .career-shell, [role=dialog], [role=alertdialog]";
const skipSelector = getPadSelector(PadRole.SKIP.value);
const followSelector = getPadSelector(PadRole.FOLLOW.value);
const SCROLL_STEP = 90;

const directions = {
  [ArenaInputCommand.UP.value]: { x: 0, y: -1, key: "ArrowUp" },
  [ArenaInputCommand.DOWN.value]: { x: 0, y: 1, key: "ArrowDown" },
  [ArenaInputCommand.LEFT.value]: { x: -1, y: 0, key: "ArrowLeft" },
  [ArenaInputCommand.RIGHT.value]: { x: 1, y: 0, key: "ArrowRight" },
} as const;

type DirectionCommand = keyof typeof directions;

type Origin = { element: HTMLElement; identity: string };

type Layer = { element: HTMLElement; origin: Origin | undefined };

type Place = { key: string; identity?: string };

type Scene = { scope: HTMLElement; surface: HTMLElement | undefined; targets: HTMLElement[] };

type MoveParams = { command: DirectionCommand; scene: Scene };

type ShownParams = { origin: HTMLElement; candidates: readonly HTMLElement[] };

type ScrollParams = { x: number; y: number };

type Params = { getRoot: () => HTMLElement | null; onMain: () => void };

function isDirection(command: ArenaInputCommand): command is DirectionCommand {
  return command in directions;
}

function isPageArea(element: HTMLElement): boolean {
  return element.matches(pageSelector) || element.querySelector("#aegis-main") !== null;
}

function isRadio(element: HTMLElement): element is HTMLInputElement {
  return element instanceof HTMLInputElement && element.type === "radio";
}

export function createCareerPadController({ getRoot, onMain }: Params) {
  const layers: Layer[] = [];
  const places: Place[] = [];
  let current: HTMLElement | undefined;
  let ancestors: HTMLElement[] = [];
  let lastBox: DOMRect | undefined;
  let isActive = false;
  let isLeading = false;
  let isSettling = true;
  let remembered: string | undefined;

  function getScene(): Scene | undefined {
    const surface = findInputSurface(surfaceSelector);
    const scope = surface ?? getRoot();
    if (!scope) {
      return undefined;
    }
    const targets = listInputTargets(scope).filter((target) => !target.closest(skipSelector));
    return { scope, surface, targets };
  }

  function adopt(element: HTMLElement) {
    current = element;
    ancestors = [];
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
      ancestors.push(parent);
    }
    lastBox = getInputTargetBox(element);
    const place = places.at(-1);
    if (place && layers.length === 0 && element.closest("#aegis-main")) {
      place.identity = getPadIdentity(element);
    }
  }

  function focus(element: HTMLElement) {
    adopt(element);
    if (document.activeElement !== element) {
      element.focus({ preventScroll: true });
    }
    revealPadTarget(element);
  }

  function findOrigin(origin: Origin | undefined, targets: readonly HTMLElement[]) {
    return origin && !targets.includes(origin.element)
      ? targets.find((target) => getPadIdentity(target) === origin.identity)
      : origin?.element;
  }

  function closeLayers(): Origin | undefined {
    const index = layers.findIndex(({ element }) => !element.isConnected || !isInputTargetVisible(element));
    if (index < 0) {
      return undefined;
    }
    const { origin } = layers[index]!;
    layers.length = index;
    return origin;
  }

  function openLayer(element: HTMLElement, origin: Origin | undefined) {
    layers.push({
      element,
      origin: origin ?? (current ? { element: current, identity: getPadIdentity(current) } : undefined),
    });
  }

  function findFocusedArea({ scope, targets }: Scene): HTMLElement | undefined {
    const focused = document.activeElement;
    const isArea =
      focused instanceof HTMLElement &&
      focused !== scope &&
      scope.contains(focused) &&
      !focused.matches(pageSelector) &&
      !targets.includes(focused) &&
      targets.some((target) => focused.contains(target));
    return isArea ? focused : undefined;
  }

  function pickDefault({ scope, surface, targets }: Scene): HTMLElement | undefined {
    if (surface) {
      return findPadDefault(targets);
    }
    const content = targets.filter((target) => target.closest("#aegis-main"));
    const known = remembered ? content.find((target) => getPadIdentity(target) === remembered) : undefined;
    return known ?? findPadDefault(content) ?? targets.find((target) => scope.contains(target));
  }

  function findNeighbor(targets: readonly HTMLElement[]): HTMLElement | undefined {
    const box = lastBox;
    const area = ancestors.find(
      (ancestor) =>
        ancestor.isConnected && (isPageArea(ancestor) || targets.some((target) => ancestor.contains(target))),
    );
    if (!box || !area || isPageArea(area)) {
      return undefined;
    }
    return findNearestPadTarget({ box, targets: targets.filter((target) => area.contains(target)) });
  }

  function refresh() {
    if (!isActive) {
      return;
    }
    const scene = getScene();
    if (!scene) {
      return;
    }
    const { scope, surface, targets } = scene;
    const focused = document.activeElement;
    if (!isLeading) {
      current = focused instanceof HTMLElement && isInputTargetUsable(focused) ? focused : undefined;
      return;
    }
    const origin = closeLayers();
    const area = surface ?? findFocusedArea(scene);
    const isNewArea = area !== undefined && layers.every(({ element }) => element !== area);
    if (area && isNewArea) {
      openLayer(area, origin);
    }
    const isUsable = focused instanceof HTMLElement && scope.contains(focused) && isInputTargetUsable(focused);
    if (isUsable && focused !== current) {
      isSettling = false;
      adopt(focused);
      return;
    }
    if (surface?.matches(listSelector)) {
      current = focused instanceof HTMLElement && surface.contains(focused) ? focused : undefined;
      return;
    }
    if (area && isNewArea) {
      const inside = targets.filter((target) => area.contains(target));
      const first = findPadDefault(inside);
      if (first) {
        focus(first);
        return;
      }
    }
    const returned = findOrigin(origin, targets);
    if (returned) {
      focus(returned);
      return;
    }
    const isHeld = current?.isConnected && scope.contains(current) && isInputTargetVisible(current);
    if (isHeld && current && !isSettling) {
      if (isInputTargetUsable(current) && document.activeElement !== current) {
        focus(current);
      }
      lastBox = getInputTargetBox(current);
      return;
    }
    const next = (isSettling ? undefined : findNeighbor(targets)) ?? pickDefault(scene);
    if (!next) {
      current = undefined;
    } else if (next !== current || document.activeElement !== next) {
      focus(next);
    }
  }

  function arrive(key: string) {
    const index = places.findIndex((place) => place.key === key);
    if (index < 0) {
      places.push({ key });
    } else {
      places.length = index + 1;
    }
    remembered = places.at(-1)?.identity;
    layers.length = 0;
    settle();
    refresh();
  }

  function settle() {
    const focused = document.activeElement;
    if (isLeading && focused instanceof HTMLElement && !focused.matches(pageSelector)) {
      focused.blur();
    }
    current = undefined;
    isSettling = true;
  }

  function press(element: HTMLElement) {
    if (isPadMain(element)) {
      onMain();
    }
    element.click();
  }

  function findShown({ origin, candidates }: ShownParams): HTMLElement[] {
    const shown = candidates.filter((target) => getPadShownBox(target));
    const [scroller] = listPadScrollers(origin);
    const inside = shown.filter((target) => scroller?.contains(target));
    return inside.length > 0 ? inside : shown;
  }

  function move({ command, scene }: MoveParams) {
    const { x, y, key } = directions[command];
    const { scope, surface, targets } = scene;
    if (surface?.matches(listSelector)) {
      sendInputKey({ element: (document.activeElement as HTMLElement | null) ?? surface, key });
      return;
    }
    if (!current) {
      return;
    }
    if (x !== 0 && stepPadField({ field: current, delta: x })) {
      return;
    }
    const origin = current;
    const candidates = targets.filter((target) => isPadTargetReachable({ target, current: origin }));
    const isShown = getPadShownBox(origin) !== undefined;
    const shown = isShown ? [] : findShown({ origin, candidates });
    let next =
      shown.length > 0
        ? findNearestPadTarget({ box: getInputTargetBox(origin), targets: shown })
        : findDirectionalTarget({
            current: origin,
            candidates,
            command,
            getBox: (target) => clipPadBox(target) ?? getInputTargetBox(target),
          });
    if (!next) {
      scrollPadArea({ scope, target: origin, x: x * SCROLL_STEP, y: y * SCROLL_STEP });
      return;
    }
    const isSameGroup = isRadio(next) && isRadio(origin) && next.name === origin.name;
    if (isRadio(next) && !isSameGroup) {
      const { name } = next;
      next = targets.find((target) => isRadio(target) && target.name === name && target.checked) ?? next;
    }
    focus(next);
    if ((isSameGroup || next.matches(followSelector)) && !isPadChoice(next)) {
      next.click();
    }
  }

  function confirm({ surface, targets }: Scene) {
    if (surface?.matches(listSelector)) {
      sendInputKey({ element: (document.activeElement as HTMLElement | null) ?? surface, key: "Enter" });
      return;
    }
    if (!current || !isInputTargetUsable(current)) {
      return;
    }
    const main = targets.filter(isPadMain).at(-1);
    if (current.matches('[role="combobox"]')) {
      sendInputKey({ element: current, key: "Enter" });
    } else if (main && isRadio(current) && current.checked) {
      focus(main);
    } else if (main && current.matches(followSelector) && isPadChoice(current)) {
      press(main);
    } else if (current instanceof HTMLSelectElement) {
      stepPadField({ field: current, delta: 1 });
    } else {
      press(current);
    }
  }

  function cancel({ scope, surface }: Scene) {
    if (surface) {
      const cancellation = new Event(InputSurfaceEvent.CANCEL.value, { cancelable: true });
      surface.dispatchEvent(cancellation);
      if (cancellation.defaultPrevented) {
        return;
      }
    }
    const back = findPadElement({ scope, role: PadRole.BACK.value });
    if (back) {
      back.click();
    } else if (surface) {
      const focused = document.activeElement;
      const element = focused instanceof HTMLElement && surface.contains(focused) ? focused : surface;
      sendInputKey({ element, key: "Escape" });
    }
  }

  function step({ scope }: Scene, delta: -1 | 1) {
    const next = findPadStep({ scope, delta });
    if (next) {
      next.click();
      remembered = undefined;
      settle();
    }
  }

  function pressMain({ targets }: Scene) {
    const main = targets.filter(isPadMain).at(-1);
    if (main) {
      focus(main);
      press(main);
    }
  }

  function toggleMenu(scene: Scene) {
    if (scene.surface?.matches(".career-pause")) {
      cancel(scene);
    } else if (!scene.surface) {
      findPadElement({ scope: scene.scope, role: PadRole.MENU.value })?.click();
    }
  }

  function follow() {
    isActive = true;
    refresh();
  }

  function wake() {
    const focused = document.activeElement;
    isActive = true;
    isLeading = true;
    isSettling = !(focused instanceof HTMLElement && isInputTargetUsable(focused));
    refresh();
  }

  function handle(command: ArenaInputCommand) {
    if (!isLeading) {
      const isShown = current !== undefined && isActive;
      wake();
      if (!isShown && (command === ArenaInputCommand.CONFIRM.value || (isDirection(command) && isSettling))) {
        return;
      }
    }
    refresh();
    const scene = getScene();
    if (!scene) {
      return;
    }
    isSettling = false;
    if (isDirection(command)) {
      move({ command, scene });
    } else if (command === ArenaInputCommand.CONFIRM.value) {
      confirm(scene);
    } else if (command === ArenaInputCommand.CANCEL.value) {
      cancel(scene);
    } else if (command === ArenaInputCommand.INSPECT.value) {
      if (current) {
        findPadDetails({ target: current, scope: scene.scope })?.click();
      }
    } else if (command === ArenaInputCommand.TURN.value) {
      pressMain(scene);
    } else if (command === ArenaInputCommand.MENU.value) {
      toggleMenu(scene);
    } else if (command === ArenaInputCommand.PREVIOUS_REGION.value) {
      step(scene, -1);
    } else if (command === ArenaInputCommand.NEXT_REGION.value) {
      step(scene, 1);
    }
  }

  function scroll({ x, y }: ScrollParams) {
    const scene = getScene();
    if (scene) {
      scrollPadArea({ scope: scene.scope, target: current, x, y });
    }
  }

  function release() {
    isActive = false;
    isLeading = false;
  }

  function getCurrent() {
    return isActive ? current : undefined;
  }

  function getActions() {
    const scene = isActive ? getScene() : undefined;
    if (!scene) {
      return {};
    }
    const { scope, surface, targets } = scene;
    const usable = current && (isInputTargetUsable(current) || surface?.matches(listSelector)) ? current : undefined;
    const main = targets.filter(isPadMain).at(-1);
    return {
      confirm: usable,
      back: findPadElement({ scope, role: PadRole.BACK.value }) ?? surface,
      details: usable && findPadDetails({ target: usable, scope }),
      main: main === current ? undefined : main,
      previous: findPadStep({ scope, delta: -1 }),
      next: findPadStep({ scope, delta: 1 }),
      menu: surface ? undefined : findPadElement({ scope, role: PadRole.MENU.value }),
    };
  }

  function hasTargets() {
    return (getScene()?.targets.length ?? 0) > 0;
  }

  return { arrive, follow, wake, handle, refresh, scroll, release, hasTargets, getCurrent, getActions };
}
