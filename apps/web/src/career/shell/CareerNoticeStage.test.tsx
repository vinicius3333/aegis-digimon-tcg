import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { CareerNoticeSlot } from "@/career/shell/CareerNoticeSlot";
import { CareerNoticeStage } from "@/career/shell/CareerNoticeStage";

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(HTMLElement.prototype, "checkVisibility");
});

function renderSlots(hasDialog: boolean) {
  return (
    <CareerNoticeStage notice={<p>Saved</p>}>
      <div data-testid="page">
        <CareerNoticeSlot />
      </div>
      {hasDialog ? (
        <div data-testid="dialog">
          <CareerNoticeSlot />
        </div>
      ) : null}
    </CareerNoticeStage>
  );
}

it("shows the notice once, in the slot that opened last", () => {
  const { rerender } = render(renderSlots(false));
  expect(screen.getByTestId("page").textContent).toBe("Saved");
  rerender(renderSlots(true));
  expect(screen.getByTestId("dialog").textContent).toBe("Saved");
  expect(screen.getAllByText("Saved")).toHaveLength(1);
  rerender(renderSlots(false));
  expect(screen.getByTestId("page").textContent).toBe("Saved");
});

it("skips a slot inside a closed sheet", () => {
  Object.defineProperty(HTMLElement.prototype, "checkVisibility", {
    configurable: true,
    value(this: HTMLElement) {
      return this.dataset.testid !== "dialog";
    },
  });
  render(renderSlots(true));
  expect(screen.getByTestId("page").textContent).toBe("Saved");
});
