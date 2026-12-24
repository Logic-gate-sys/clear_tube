import { describe, expect, it } from "vitest";
import { DEFAULT_PREFERENCES } from "../../shared/domain/profile";
import { getYouTubeRestrictionStyles, isYouTubeAutoplayEnabled } from "./restrictions";

describe("YouTube content settings", () => {
  it("disables Shorts by default without hiding comments or playlists", () => {
    const styles = getYouTubeRestrictionStyles("both", DEFAULT_PREFERENCES);
    expect(styles).toContain("ytd-reel-shelf-renderer");
    expect(styles).not.toContain("#comments");
    expect(styles).not.toContain("#playlist");
  });

  it("grayscales the video element when enabled", () => {
    const styles = getYouTubeRestrictionStyles("watching", { ...DEFAULT_PREFERENCES, grayscaleVideo: true });
    expect(styles).toContain("video.html5-main-video");
    expect(styles).toContain("grayscale(1)");
  });

  it("can hide comments, playlists, search suggestions, and recommendations independently", () => {
    const styles = getYouTubeRestrictionStyles("watching", {
      ...DEFAULT_PREFERENCES,
      hideComments: true,
      hidePlaylist: true,
      hideSuggestions: true,
      hideRecommendations: true
    });
    expect(styles).toContain("#comments");
    expect(styles).toContain("#playlist");
    expect(styles).toContain("#suggestions");
    expect(styles).toContain("#related");
    expect(styles).toContain("ytd-browse[page-subtype='home']");
  });

  it("does not apply optional content filters when they are disabled", () => {
    const styles = getYouTubeRestrictionStyles("scrolling", {
      ...DEFAULT_PREFERENCES,
      disableShorts: false,
      grayscaleVideo: false,
      hideComments: false,
      hidePlaylist: false,
      hideSuggestions: false,
      hideRecommendations: false
    });
    expect(styles).not.toContain("ytd-reel-shelf-renderer");
    expect(styles).not.toContain("#comments");
    expect(styles).not.toContain("#playlist");
    expect(styles).not.toContain("#suggestions");
    expect(styles).not.toContain("grayscale(1)");
  });

  it("recognizes autoplay state from YouTube's switch accessibility state", () => {
    expect(isYouTubeAutoplayEnabled({ ariaChecked: "true", ariaLabel: null, title: null, tooltip: null })).toBe(true);
    expect(isYouTubeAutoplayEnabled({ ariaChecked: "false", ariaLabel: null, title: null, tooltip: null })).toBe(false);
  });

  it("recognizes autoplay state from accessible labels and tooltips", () => {
    expect(isYouTubeAutoplayEnabled({ ariaChecked: null, ariaLabel: "Autoplay is on", title: null, tooltip: null })).toBe(true);
    expect(isYouTubeAutoplayEnabled({ ariaChecked: null, ariaLabel: null, title: "Turn off autoplay", tooltip: null })).toBe(true);
    expect(isYouTubeAutoplayEnabled({ ariaChecked: null, ariaLabel: "Autoplay is off", title: null, tooltip: null })).toBe(false);
    expect(isYouTubeAutoplayEnabled({ ariaChecked: null, ariaLabel: null, title: null, tooltip: "Turn on autoplay" })).toBe(false);
  });

  it("fails closed when autoplay state is unknown rather than toggling blindly", () => {
    expect(isYouTubeAutoplayEnabled({ ariaChecked: null, ariaLabel: null, title: null, tooltip: null })).toBe(false);
  });
});
