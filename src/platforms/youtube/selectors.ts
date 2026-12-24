export const YOUTUBE_SELECTORS = {
  shorts: [
    "ytd-reel-shelf-renderer",
    "ytd-reel-item-renderer",
    "ytd-rich-shelf-renderer[is-shorts]",
    "ytd-shorts",
    "ytd-reel-video-renderer",
    "ytd-guide-entry-renderer a[title='Shorts']",
    "a[title='Shorts']"
  ].join(", "),
  homeFeed: "ytd-browse[page-subtype='home'] ytd-rich-grid-renderer",
  relatedVideos: "#related, ytd-watch-next-secondary-results-renderer",
  comments: "#comments, ytd-comments",
  playlist: "#playlist, ytd-playlist-panel-renderer, ytd-browse[page-subtype='playlist']",
  searchSuggestions: [
    "ytd-searchbox #suggestions",
    "ytd-searchbox [role='listbox']",
    "tp-yt-paper-listbox#suggestions"
  ].join(", "),
  autoplay: "button.ytp-autonav-toggle-button, .ytp-autonav-toggle-button[role='switch'], .ytp-autonav-toggle-button",
  video: "video.html5-main-video"
} as const;
