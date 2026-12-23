export const YOUTUBE_SELECTORS = {
  shorts: "ytd-reel-shelf-renderer, ytd-guide-entry-renderer a[title='Shorts']",
  homeFeed: "ytd-browse[page-subtype='home'] ytd-rich-grid-renderer",
  relatedVideos: "#related, ytd-watch-next-secondary-results-renderer",
  autoplay: ".ytp-autonav-toggle-button"
} as const;
