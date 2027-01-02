import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useCareerMusic } from "@/career/useCareerMusic";

const sound = vi.hoisted(() => ({ startMusic: vi.fn<() => void>(), stopMusic: vi.fn<() => void>() }));
vi.mock("@/design/sound", () => sound);

afterEach(cleanup);

describe("the music of the Career screens", () => {
  it("plays while Career is open and stops once when it closes", () => {
    const { rerender, unmount } = renderHook(useCareerMusic);
    rerender();
    expect(sound.startMusic).toHaveBeenCalledExactlyOnceWith({ theme: "screens" });
    expect(sound.stopMusic).not.toHaveBeenCalled();
    unmount();
    expect(sound.stopMusic).toHaveBeenCalledOnce();
  });
});
