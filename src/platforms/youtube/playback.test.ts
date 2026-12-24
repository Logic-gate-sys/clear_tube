import { describe, expect, it, vi } from "vitest";
import { pauseMediaElements } from "./playback";

describe("YouTube playback lock", () => {
  it("pauses every active media element", () => {
    const video = { pause: vi.fn() };
    const audio = { pause: vi.fn() };

    pauseMediaElements([video, audio]);

    expect(video.pause).toHaveBeenCalledOnce();
    expect(audio.pause).toHaveBeenCalledOnce();
  });

  it("continues pausing other media if one element throws", () => {
    const broken = { pause: vi.fn(() => { throw new Error("detached media"); }) };
    const audio = { pause: vi.fn() };

    expect(() => pauseMediaElements([broken, audio])).not.toThrow();
    expect(broken.pause).toHaveBeenCalledOnce();
    expect(audio.pause).toHaveBeenCalledOnce();
  });
});
