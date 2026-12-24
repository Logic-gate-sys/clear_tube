export interface PausableMedia {
  pause(): void;
}

/** Pause every supplied media element without allowing one failure to stop the rest. */
export function pauseMediaElements(elements: Iterable<PausableMedia>): void {
  for (const element of elements) {
    try {
      element.pause();
    } catch {
      // A detached or already-disposed media element should not prevent
      // other active media from being stopped.
    }
  }
}

/** Stop all native video and audio playback on the current YouTube document. */
export function pauseYouTubePlayback(): void {
  pauseMediaElements(Array.from(document.querySelectorAll<HTMLMediaElement>("video, audio")));
}
