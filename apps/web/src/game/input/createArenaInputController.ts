import { findDirectionalTarget } from "@/game/input/findDirectionalTarget";
import { findInputSurface } from "@/game/input/findInputSurface";
import { isArenaNativeInputTarget } from "@/game/input/isArenaNativeInputTarget";
import { isInputTargetVisible } from "@/game/input/isInputTargetVisible";
import { listInputTargets } from "@/game/input/listInputTargets";
import { sendInputKey } from "@/game/input/sendInputKey";
import { InputSurfaceEvent } from "@/design/InputSurfaceEvent";
import { isArenaTypingTarget } from "@/game/input/isArenaTypingTarget";
import { ArenaInputCommand } from "@/game/input/ArenaInputCommand";
import { ArenaInputRegion } from "@/game/input/ArenaInputRegion";

const turnSelector = "[data-arena-turn]";
const menuSelector = "[data-arena-menu]";
const suggestedSelector = "[data-arena-suggested]";
const modalSelector = '[role="dialog"][aria-modal="true"]';
const companionSelector = ".match-chat-window";
const surfaceActionSelector = ".arena-permanent-inspector__actions button";
const promptActionSelector =
  ".board-prompt__actions :is(.aegis-button--primary, .aegis-button--secondary), .decision-board-return .aegis-button--primary:not([data-arena-cancel])";
const choiceSelector =
  ".decision-overlay__candidate, .material-prompt__candidate, .trigger-chooser__option, .effect-choice__option, .digivolve-cost-choice__option, .counter-overlay__card";
const choiceTileSelector = ".decision-candidate-tile, .material-prompt__tile";
const readCardSelector = ".decision-card-inspect";
const cardLinkSelector = ".decision-overlay__source-art, .attack-target__source, .counter-overlay__art-link";
const viewBoardSelector = ".decision-overlay__view-board, .decision-action-bar__board, .perk-draft__board";
const perkReturnSelector = ".perk-draft-return";
const primarySelector = ".aegis-button--primary";
const boardCancelSelector = `.decision-board-return [data-arena-cancel], .board-prompt [data-arena-cancel], ${perkReturnSelector}`;
const surfaceSelector = '[role="dialog"], [role="alertdialog"], [role="menu"], [data-arena-surface]';

type Params = {
  getRoot: () => HTMLElement | null;
  onCancel: () => void;
};

type ArrowCandidateParams = {
  current: HTMLElement;
  scope: HTMLElement | undefined;
  targets: HTMLElement[];
};

type RememberedTarget = {
  element: HTMLElement;
  identity: string | undefined;
  position: number;
};

function getIdentity(element: HTMLElement) {
  return element.dataset.handInstanceId ?? element.dataset.permanentId ?? element.dataset.arenaInputId;
}

function isSuggested(element: HTMLElement) {
  return element.matches(suggestedSelector);
}

export function createArenaInputController({ getRoot, onCancel }: Params) {
  const memories = new Map<string, RememberedTarget>();
  const surfaces: { element: HTMLElement; origin: HTMLElement | null }[] = [];
  let focused: HTMLElement | undefined;
  let lastRegion: string = ArenaInputRegion.HAND.value;
  let active = false;
  let activating = false;
  let suggestions = new Set<HTMLElement | string>();

  function getSurfaces() {
    const top = findInputSurface(surfaceSelector);
    const modal = top?.matches(companionSelector) ? findInputSurface(modalSelector) : undefined;
    return { scope: modal ?? top, companion: modal && top };
  }

  function getScope() {
    return getSurfaces().scope;
  }

  function findReadCard(element: Element | null | undefined) {
    return (
      element?.querySelector<HTMLElement>("[data-arena-inspect]") ??
      element?.closest(choiceTileSelector)?.querySelector<HTMLElement>(readCardSelector)
    );
  }

  function isRepeatedByChoice(target: HTMLElement) {
    return (
      target.matches(readCardSelector) &&
      !!target.closest(choiceTileSelector)?.querySelector("button[aria-pressed]:not(:disabled)")
    );
  }

  function listSurfaceTargets(surface: HTMLElement) {
    return listInputTargets(surface).filter((target) => !isRepeatedByChoice(target));
  }

  function findSurfaceDefault(targets: HTMLElement[]) {
    return (
      targets.find((target) => target.matches(choiceSelector)) ??
      targets.find((target) => target.matches(primarySelector)) ??
      targets.find((target) => !target.matches(cardLinkSelector)) ??
      targets[0]
    );
  }

  function getAvailable() {
    const root = getRoot();
    if (!root) {
      return { scope: undefined, targets: [] as HTMLElement[] };
    }
    const { scope, companion } = getSurfaces();
    if (scope) {
      return { scope, targets: [scope, companion].flatMap((surface) => (surface ? listSurfaceTargets(surface) : [])) };
    }
    const layout = root.closest<HTMLElement>(".game-layout") ?? root;
    const targets = listInputTargets(layout);
    for (const rail of document.querySelectorAll<HTMLElement>(
      ".board-prompt, .decision-board-return, .effect-confirm",
    )) {
      if (!layout.contains(rail) && isInputTargetVisible(rail)) {
        targets.push(...listInputTargets(rail));
      }
    }
    targets.push(
      ...Array.from(document.querySelectorAll<HTMLElement>(perkReturnSelector)).filter(isInputTargetVisible),
    );
    return { scope, targets };
  }

  function getRegion(element: HTMLElement) {
    return element.closest<HTMLElement>("[data-arena-region]")?.dataset.arenaRegion ?? ArenaInputRegion.CONTROLS.value;
  }

  function listRegionCards(targets: HTMLElement[], region: string) {
    const inRegion = targets.filter((target) => getRegion(target) === region);
    const cards = inRegion.filter(getIdentity);
    return cards.length > 0 ? cards : inRegion;
  }

  function focusTarget(element: HTMLElement, targets: HTMLElement[]) {
    focused?.removeAttribute("data-arena-focused");
    focused = element;
    element.setAttribute("data-arena-focused", "true");
    element.focus({ preventScroll: true });
    element.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    if (!getScope()) {
      lastRegion = getRegion(element);
      const position = listRegionCards(targets, lastRegion).indexOf(element);
      memories.set(lastRegion, { element, identity: getIdentity(element), position: Math.max(0, position) });
    }
  }

  function findCancel() {
    const { scope, companion } = getSurfaces();
    const surface = companion?.contains(document.activeElement) ? companion : scope;
    return (
      surface?.querySelector<HTMLElement>("[data-arena-cancel]") ??
      Array.from(surface?.querySelectorAll<HTMLElement>(viewBoardSelector) ?? []).find(isInputTargetVisible)
    );
  }

  function findRemembered(targets: HTMLElement[], region: string) {
    const cards = listRegionCards(targets, region);
    const memory = memories.get(region);
    if (!memory) {
      return cards[0];
    }
    return (
      targets.find(
        (element) => element === memory.element || (memory.identity && getIdentity(element) === memory.identity),
      ) ?? cards[Math.min(memory.position, cards.length - 1)]
    );
  }

  function findAnswer({ scope, targets }: { scope: HTMLElement | undefined; targets: HTMLElement[] }) {
    if (!scope) {
      return targets.find((target) => target.matches(promptActionSelector));
    }
    const answers = targets.filter((target) => target.matches(primarySelector));
    return answers.length === 1 ? answers[0] : undefined;
  }

  function refresh() {
    if (!active) {
      return;
    }
    if (isArenaTypingTarget(document.activeElement) || isArenaNativeInputTarget(document.activeElement)) {
      return;
    }
    const { scope, targets } = getAvailable();
    const suggested = scope ? [] : targets.filter(isSuggested);
    const current = document.activeElement;
    const wasSuggested = (target: HTMLElement) => suggestions.has(getIdentity(target) ?? target);
    const currentStaysSuggested = suggested.some((target) => target === current && wasSuggested(target));
    const fresh = currentStaysSuggested ? undefined : suggested.find((target) => !wasSuggested(target));
    if (!scope) {
      suggestions = new Set(suggested.map((target) => getIdentity(target) ?? target));
    }
    const previous = surfaces.at(-1);
    if (scope && previous?.element !== scope) {
      const existing = surfaces.findIndex((entry) => entry.element === scope);
      if (existing >= 0) {
        const closed = surfaces.splice(existing + 1);
        const origin = closed[0]?.origin;
        if (origin && targets.includes(origin)) {
          focusTarget(origin, targets);
          return;
        }
      } else {
        surfaces.push({ element: scope, origin: focused ?? (document.activeElement as HTMLElement | null) });
        const action = targets.find((target) => target.matches(surfaceActionSelector));
        const isBesideScope = !!current?.closest(companionSelector) && !scope.contains(current);
        const start = action ?? (isBesideScope ? findSurfaceDefault(targets) : undefined);
        if (start) {
          focusTarget(start, targets);
          return;
        }
      }
    } else if (!scope && previous) {
      const origin = surfaces[0]?.origin;
      surfaces.length = 0;
      if (!fresh && origin && targets.includes(origin)) {
        focusTarget(origin, targets);
        return;
      }
    }
    const currentIsTarget = current instanceof HTMLElement && targets.includes(current);
    if (fresh && fresh !== focused && !(activating && currentIsTarget)) {
      focusTarget(fresh, targets);
      return true;
    }
    if (current instanceof HTMLElement && currentIsTarget) {
      if (focused !== current) {
        focusTarget(current, targets);
      }
      return;
    }
    if (scope) {
      const first = findSurfaceDefault(targets);
      if (first) {
        focusTarget(first, targets);
      }
      return;
    }
    const restingRegion = lastRegion === ArenaInputRegion.CONTROLS.value ? ArenaInputRegion.HAND.value : lastRegion;
    const fallback = findRemembered(targets, restingRegion) ?? findRemembered(targets, lastRegion) ?? targets[0];
    if (fallback) {
      focusTarget(fallback, targets);
    }
  }

  function getArrowCandidates({ current, scope, targets }: ArrowCandidateParams) {
    if (scope) {
      return targets;
    }
    const suggested = targets.filter(isSuggested);
    if (suggested.length > 1 && suggested.includes(current)) {
      return suggested;
    }
    return targets.filter((target) => getRegion(target) === getRegion(current));
  }

  function handle(command: ArenaInputCommand) {
    if (isArenaNativeInputTarget(document.activeElement)) {
      return;
    }
    if (command === ArenaInputCommand.CONFIRM.value || command === ArenaInputCommand.CANCEL.value) {
      const press = new Event(InputSurfaceEvent.BOARD_PRESS.value, { bubbles: true, cancelable: true });
      (document.activeElement ?? document.body).dispatchEvent(press);
      if (press.defaultPrevented) {
        return;
      }
    }
    activating = !active;
    active = true;
    const jumped = refresh();
    activating = false;
    if (jumped) {
      return;
    }
    const { scope, targets } = getAvailable();
    const current = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
    if (current?.dataset.arenaReordering) {
      if (command === ArenaInputCommand.CANCEL.value) {
        sendInputKey({ element: current, key: "Escape" });
      } else if (command === ArenaInputCommand.CONFIRM.value) {
        current.click();
      } else if (command === ArenaInputCommand.UP.value || command === ArenaInputCommand.DOWN.value) {
        sendInputKey({ element: current, key: command === ArenaInputCommand.UP.value ? "ArrowUp" : "ArrowDown" });
      }
      return;
    }
    if (command === ArenaInputCommand.CANCEL.value) {
      const boundary =
        scope ??
        Array.from(document.querySelectorAll<HTMLElement>(".decision-board-return, .board-prompt"))
          .filter(isInputTargetVisible)
          .at(-1);
      const cancellation = new Event(InputSurfaceEvent.CANCEL.value, { cancelable: true });
      boundary?.dispatchEvent(cancellation);
      if (cancellation.defaultPrevented) {
        return;
      }
      const cancel = findCancel();
      if (cancel && isInputTargetVisible(cancel) && !cancel.matches(":disabled")) {
        cancel.click();
      } else if (!scope) {
        const back = document.querySelector<HTMLElement>(boardCancelSelector);
        if (back && isInputTargetVisible(back)) {
          back.click();
        } else {
          onCancel();
        }
      }
      return;
    }
    if (command === ArenaInputCommand.CONFIRM.value) {
      if (current && targets.includes(current)) {
        current.click();
      }
      return;
    }
    if (command === ArenaInputCommand.INSPECT.value) {
      const inspect = findReadCard(current);
      if (inspect) {
        inspect.click();
      } else if (current?.dataset.inspectable) {
        current.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
      } else if (current?.dataset.handInstanceId) {
        current.click();
      }
      return;
    }
    if (command === ArenaInputCommand.MENU.value) {
      const menu = scope ? undefined : targets.find((target) => target.matches(menuSelector));
      if (menu) {
        focusTarget(menu, targets);
        menu.click();
      }
      return;
    }
    if (command === ArenaInputCommand.TURN.value) {
      const answer = findAnswer({ scope, targets });
      if (answer) {
        focusTarget(answer, targets);
        answer.click();
        return;
      }
      const turn = scope ? undefined : targets.find((target) => target.matches(turnSelector));
      if (turn) {
        focusTarget(turn, targets);
      }
      return;
    }
    if (command === ArenaInputCommand.SCROLL_UP.value || command === ArenaInputCommand.SCROLL_DOWN.value) {
      const direction = command === ArenaInputCommand.SCROLL_UP.value ? -1 : 1;
      const candidates = [current, ...(scope ? Array.from(scope.querySelectorAll<HTMLElement>("*")) : [])];
      const scrollable = candidates.find(
        (element) =>
          element &&
          isInputTargetVisible(element) &&
          element.scrollHeight > element.clientHeight &&
          /auto|scroll/.test(getComputedStyle(element).overflowY),
      );
      scrollable?.scrollBy?.({ top: direction * Math.max(80, scrollable.clientHeight * 0.7), behavior: "instant" });
      return;
    }
    if (command === ArenaInputCommand.NEXT_REGION.value || command === ArenaInputCommand.PREVIOUS_REGION.value) {
      if (scope) {
        return;
      }
      const regions = Object.values(ArenaInputRegion)
        .map((entry) => entry.value)
        .filter((region) => targets.some((target) => getRegion(target) === region));
      const index = regions.findIndex((region) => region === (current ? getRegion(current) : lastRegion));
      const delta = command === ArenaInputCommand.NEXT_REGION.value ? 1 : -1;
      const region = regions[(index + delta + regions.length) % regions.length];
      const answer = region === ArenaInputRegion.CONTROLS.value ? findAnswer({ scope, targets }) : undefined;
      const next = answer ?? (region && findRemembered(targets, region));
      if (next) {
        focusTarget(next, targets);
      }
      return;
    }
    if (!current || !targets.includes(current)) {
      return;
    }
    const candidates = getArrowCandidates({ current, scope, targets });
    const next = findDirectionalTarget({ current, candidates, command });
    if (next) {
      focusTarget(next, targets);
    }
  }

  function activate() {
    active = true;
    refresh();
  }

  function deactivate() {
    active = false;
    suggestions.clear();
    focused?.removeAttribute("data-arena-focused");
  }

  function getHints() {
    const scope = getScope();
    const current = document.activeElement;
    return {
      inSurface: !!scope,
      canCancel: scope
        ? scope.hasAttribute("data-arena-cancelable") || !!scope.querySelector("[data-arena-cancel]")
        : Array.from(
            document.querySelectorAll<HTMLElement>(`${boardCancelSelector}, .board-prompt[data-arena-cancelable]`),
          ).some(isInputTargetVisible),
      canInspect:
        current instanceof HTMLElement &&
        (!!current.dataset.inspectable || !!current.dataset.handInstanceId || !!findReadCard(current)),
      reordering: current instanceof HTMLElement && !!current.dataset.arenaReordering,
    };
  }

  function hasTargets() {
    return getAvailable().targets.length > 0;
  }

  function getPrompts() {
    if (!active) {
      return [];
    }
    const { scope, targets } = getAvailable();
    const cancels = scope
      ? [findCancel()].flatMap((element) => element ?? [])
      : Array.from(document.querySelectorAll<HTMLElement>(boardCancelSelector));
    const prompts: { element: HTMLElement; command: ArenaInputCommand }[] = cancels
      .filter((element) => isInputTargetVisible(element) && !element.matches(":disabled"))
      .slice(0, 1)
      .map((element) => ({ element, command: ArenaInputCommand.CANCEL.value }));
    const turn =
      findAnswer({ scope, targets }) ?? (scope ? undefined : targets.find((target) => target.matches(turnSelector)));
    if (turn && turn !== focused) {
      prompts.push({ element: turn, command: ArenaInputCommand.TURN.value });
    }
    const menu = scope ? undefined : targets.find((target) => target.matches(menuSelector));
    if (menu && menu !== focused) {
      prompts.push({ element: menu, command: ArenaInputCommand.MENU.value });
    }
    if (focused?.isConnected && targets.includes(focused) && !prompts.some((prompt) => prompt.element === focused)) {
      prompts.push({ element: focused, command: ArenaInputCommand.CONFIRM.value });
      if (getHints().canInspect) {
        prompts.push({ element: focused, command: ArenaInputCommand.INSPECT.value });
      }
    }
    return prompts;
  }

  return { handle, refresh, activate, deactivate, hasTargets, getHints, getPrompts };
}
