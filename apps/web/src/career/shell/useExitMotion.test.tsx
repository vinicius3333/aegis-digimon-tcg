import { cleanup, render } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { useExitMotion } from "@/career/shell/useExitMotion";
import { motionPreference } from "@/design/motion/motionPreference";

function Sheet() {
  const mark = useRef<HTMLElement>(null);
  useExitMotion({ mark, layer: ".sheet" });
  return <section ref={mark} className="sheet" />;
}

function stubAnimate() {
  const animation = { onfinish: () => {} };
  Object.defineProperty(Element.prototype, "animate", { configurable: true, value: () => animation });
  return animation;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Reflect.deleteProperty(Element.prototype, "animate");
});

it("keeps a closed sheet on screen, inert, until it has faded", async () => {
  const animation = stubAnimate();
  const { container, rerender } = render(<Sheet />);
  rerender(<></>);
  await Promise.resolve();
  expect(container.querySelector<HTMLElement>(".sheet")?.inert).toBe(true);
  animation.onfinish();
  expect(container.querySelector(".sheet")).toBeNull();
});

it("closes at once under reduced motion", async () => {
  stubAnimate();
  vi.spyOn(motionPreference, "isReduced").mockReturnValue(true);
  const { container, rerender } = render(<Sheet />);
  rerender(<></>);
  await Promise.resolve();
  expect(container.querySelector(".sheet")).toBeNull();
});
