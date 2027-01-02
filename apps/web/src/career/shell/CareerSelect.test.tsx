import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CareerSelect } from "@/career/shell/CareerSelect";

beforeEach(() => {
  Element.prototype.scrollIntoView = () => undefined;
});

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(Element.prototype, "scrollIntoView");
});

it("opens with the keyboard and picks the option without a value", () => {
  const onChange = vi.fn<(value: string) => void>();
  render(
    <CareerSelect
      label="Set"
      value="EX1"
      options={[
        { value: "", label: "All sets" },
        { value: "EX1", label: "EX1" },
      ]}
      onChange={onChange}
    />,
  );
  fireEvent.keyDown(screen.getByRole("combobox", { name: "Set" }), { key: "Enter" });
  expect(screen.getByRole("option", { name: "EX1" }).getAttribute("data-state")).toBe("checked");
  fireEvent.keyDown(screen.getByRole("option", { name: "All sets" }), { key: "Enter" });
  expect(onChange).toHaveBeenCalledExactlyOnceWith("");
});
