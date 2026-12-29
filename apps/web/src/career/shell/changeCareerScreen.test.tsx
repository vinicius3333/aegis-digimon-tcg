import { afterEach, expect, it, vi } from "vitest";
import { changeCareerScreen } from "@/career/shell/changeCareerScreen";
import { motionPreference } from "@/design/motion/motionPreference";

type Callback = () => Promise<void>;

function stubTransitions() {
  const start = vi.fn<(callback: Callback) => object>((callback) => ({
    ready: Promise.reject(new Error("skipped")),
    updateCallbackDone: callback(),
  }));
  Object.assign(document, { startViewTransition: start });
  return start;
}

afterEach(() => {
  Reflect.deleteProperty(document, "startViewTransition");
  motionPreference.setMode("system");
});

it("changes at once where the browser has no screen transitions", () => {
  const update = vi.fn<() => void>();
  void changeCareerScreen(update);
  expect(update).toHaveBeenCalledOnce();
});

it("changes the screen inside a transition", async () => {
  const start = stubTransitions();
  const update = vi.fn<() => void>();
  await changeCareerScreen(update);
  expect(start).toHaveBeenCalledOnce();
  expect(update).toHaveBeenCalledOnce();
});

it("skips the transition when the player asked for less motion", () => {
  const start = stubTransitions();
  motionPreference.setMode("reduced");
  const update = vi.fn<() => void>();
  void changeCareerScreen(update);
  expect(start).not.toHaveBeenCalled();
  expect(update).toHaveBeenCalledOnce();
});
