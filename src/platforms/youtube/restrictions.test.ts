import { describe, expect, it } from "vitest";
import { getYouTubeRestrictionStyles } from "./restrictions";

describe("YouTube profile restrictions", () => {
  it("targets scrolling surfaces for the scrolling profile", () => {
    const styles = getYouTubeRestrictionStyles("scrolling");
    expect(styles).toContain("ytd-reel-shelf-renderer");
    expect(styles).toContain("ytd-browse[page-subtype='home']");
    expect(styles).not.toContain("#related");
  });

  it("targets video-to-video suggestions for the watching profile", () => {
    const styles = getYouTubeRestrictionStyles("watching");
    expect(styles).toContain("#related");
    expect(styles).not.toContain("ytd-reel-shelf-renderer");
    expect(styles).not.toContain("ytd-browse[page-subtype='home']");
  });

  it("combines both sets of restrictions for the combined profile", () => {
    const styles = getYouTubeRestrictionStyles("both");
    expect(styles).toContain("ytd-reel-shelf-renderer");
    expect(styles).toContain("ytd-browse[page-subtype='home']");
    expect(styles).toContain("#related");
  });
});
