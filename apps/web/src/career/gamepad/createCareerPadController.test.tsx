import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createCareerPadController } from "@/career/gamepad/createCareerPadController";
import { ArenaInputCommand } from "@/game/input/ArenaInputCommand";

const { UP, DOWN, RIGHT, CONFIRM, CANCEL, INSPECT, TURN, NEXT_REGION, PREVIOUS_REGION, MENU } = ArenaInputCommand;

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(function (this: HTMLElement) {
    return (this.isConnected ? [{}] : []) as unknown as DOMRectList;
  });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const [left = 0, top = 0] = (this.dataset.at ?? "").split(",").map(Number);
    return new DOMRect(left, top, 50, 50);
  });
});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

function setUp(content: string) {
  document.body.innerHTML = `
    <div class="career-shell">
      <header>
        <button data-at="0,0" data-pad="back">Back</button>
        <button data-at="600,0" data-pad="menu">Pause</button>
      </header>
      <div id="aegis-main" tabindex="-1">${content}</div>
    </div>`;
  const clicks: string[] = [];
  document.addEventListener("click", ({ target }) => clicks.push(getName(target as HTMLElement)), { capture: true });
  const onMain = vi.fn<() => void>();
  const controller = createCareerPadController({ getRoot: () => find(".career-shell"), onMain });
  controller.arrive("/career");
  return { controller, clicks, onMain };
}

function find(selector: string): HTMLElement {
  return document.querySelector<HTMLElement>(selector)!;
}

function getName(element: Element | null | undefined): string {
  return element?.getAttribute("value") ?? element?.textContent ?? "";
}

const twoCards = '<button data-at="0,100">First</button><button data-at="100,100">Second</button>';

it("shows the cursor on the main action before the first press moves or confirms", () => {
  const { controller, clicks } = setUp(`${twoCards}<button data-at="0,200" data-main>Fight</button>`);
  expect(controller.getCurrent()).toBeUndefined();
  controller.handle(CONFIRM.value);
  expect(getName(controller.getCurrent())).toBe("Fight");
  expect(clicks).toEqual([]);
  controller.handle(UP.value);
  controller.handle(RIGHT.value);
  controller.handle(CONFIRM.value);
  expect(clicks).toEqual(["Second"]);
});

it("moves into a dialog and returns to the control that opened it", () => {
  const { controller } = setUp(twoCards);
  controller.wake();
  controller.handle(RIGHT.value);
  document.body.insertAdjacentHTML(
    "beforeend",
    '<section role="dialog" tabindex="-1"><button data-at="0,0">Yes</button></section>',
  );
  find("[role=dialog]").focus();
  controller.refresh();
  expect(getName(document.activeElement)).toBe("Yes");
  find("[role=dialog]").remove();
  controller.refresh();
  expect(getName(document.activeElement)).toBe("Second");
});

it("enters a panel that takes focus without being a dialog", () => {
  const { controller } = setUp(`${twoCards}<section tabindex="-1"><button data-at="0,300">Buy</button></section>`);
  controller.wake();
  find("section").focus();
  controller.refresh();
  expect(getName(document.activeElement)).toBe("Buy");
  find("section").remove();
  controller.refresh();
  expect(getName(document.activeElement)).toBe("First");
});

it("chooses the nearest entry of the same list when the focused one leaves", () => {
  const { controller } = setUp(
    '<button data-at="0,60" data-main>Go</button><ul><button data-at="0,100">A</button><button data-at="0,160">B</button><button data-at="0,220">C</button></ul>',
  );
  controller.wake();
  controller.handle(DOWN.value);
  controller.handle(DOWN.value);
  document.activeElement!.remove();
  controller.refresh();
  expect(getName(document.activeElement)).toBe("A");
});

it("returns to the last control of a screen on the way back, not on the way in", () => {
  const { controller } = setUp(twoCards);
  controller.wake();
  controller.handle(RIGHT.value);
  find("#aegis-main").innerHTML = '<button data-at="0,100">Other</button>';
  controller.arrive("/career/shop");
  expect(getName(document.activeElement)).toBe("Other");
  find("#aegis-main").innerHTML = twoCards;
  controller.arrive("/career");
  expect(getName(document.activeElement)).toBe("Second");
});

it("keeps looking for the best start until the player acts", () => {
  const { controller } = setUp('<button data-at="0,100">Skip</button>');
  controller.wake();
  find("#aegis-main").insertAdjacentHTML("beforeend", '<button data-at="0,200" data-main>Continue</button>');
  controller.refresh();
  expect(getName(document.activeElement)).toBe("Continue");
  controller.handle(UP.value);
  find("#aegis-main").insertAdjacentHTML("beforeend", '<button data-at="0,300" data-main>Next</button>');
  controller.refresh();
  expect(getName(document.activeElement)).toBe("Skip");
});

it("holds its place while the focused button is busy", () => {
  const { controller } = setUp(`${twoCards}<button data-at="0,200" data-main>Buy</button>`);
  controller.wake();
  const buy = document.activeElement as HTMLButtonElement;
  controller.handle(CONFIRM.value);
  buy.disabled = true;
  controller.refresh();
  expect(controller.getCurrent()).toBe(buy);
  buy.disabled = false;
  controller.refresh();
  expect(document.activeElement).toBe(buy);
});

it("selects while moving through radios and followed entries, then confirms the main action", () => {
  const { controller, clicks, onMain } = setUp(`
    <label data-at="0,100"><input type="radio" name="starter" value="agumon" checked /></label>
    <label data-at="100,100"><input type="radio" name="starter" value="gabumon" /></label>
    <button data-at="0,200" data-pad="follow" aria-current="true">Rival 1</button>
    <button data-at="100,200" data-pad="follow">Rival 2</button>
    <button data-at="0,300" data-main>Go</button>`);
  controller.wake();
  controller.handle(RIGHT.value);
  expect(find('[value="gabumon"]').matches(":checked")).toBe(true);
  controller.handle(CONFIRM.value);
  expect(getName(document.activeElement)).toBe("Go");
  expect(clicks).toEqual(["gabumon"]);
  controller.handle(UP.value);
  controller.handle(CONFIRM.value);
  expect(clicks).toEqual(["gabumon", "Go"]);
  expect(onMain).toHaveBeenCalledOnce();
});

it("presses back, menu, details, main and tabs from anywhere on the page", () => {
  const { controller, clicks } = setUp(`
    <nav data-pad="tabs"><button>One</button><button aria-current="page">Two</button><button>Three</button></nav>
    <div><button data-at="0,100" data-pad="start">Card</button><button data-at="50,100" data-pad="details">Details</button></div>
    <button data-at="0,200" data-main>Play</button>`);
  controller.wake();
  for (const { value } of [INSPECT, TURN, MENU, PREVIOUS_REGION, NEXT_REGION, CANCEL]) {
    controller.handle(value);
  }
  expect(clicks).toEqual(["Details", "Play", "Pause", "One", "Three", "Back"]);
});

it("closes the top dialog before leaving the page and never clicks a hidden back button", () => {
  const { controller, clicks } = setUp(twoCards);
  controller.wake();
  document.body.insertAdjacentHTML(
    "beforeend",
    '<section role="dialog"><button data-at="0,0">Yes</button><button data-at="0,50" data-arena-cancel>No</button></section>',
  );
  const onCancel = vi.fn<(event: Event) => void>((event) => event.preventDefault());
  find("[role=dialog]").addEventListener("arena-input-cancel", onCancel);
  controller.handle(CANCEL.value);
  expect(onCancel).toHaveBeenCalledOnce();
  expect(clicks).toEqual([]);
  find("[role=dialog]").remove();
  find("header").hidden = true;
  controller.handle(CANCEL.value);
  expect(clicks).toEqual([]);
});

it("only follows native focus until arrows or a controller take the lead", () => {
  const { controller } = setUp(`<h1 tabindex="-1">Title</h1>${twoCards}`);
  controller.follow();
  find("h1").focus();
  controller.refresh();
  expect(document.activeElement).toBe(find("h1"));
  expect(controller.getCurrent()).toBeUndefined();
  find("#aegis-main button").focus();
  controller.refresh();
  expect(getName(controller.getCurrent())).toBe("First");
  controller.handle(RIGHT.value);
  expect(getName(document.activeElement)).toBe("Second");
});
