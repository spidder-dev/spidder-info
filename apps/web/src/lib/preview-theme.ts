"use client";

import { useSyncExternalStore } from "react";

/**
 * The theme the live previews of spidder.ui's components show, each in its own box, apart from the site's own
 * theme. Light until a visitor picks dark; the pick is kept, so the next page's
 * previews start in it, and every preview on a page follows it.
 */
export type PreviewTheme = "light" | "dark";

/** Where the pick is kept. Not the site's own key (THEME_KEY), and not an app's (spidder-theme:<title>). */
export const PREVIEW_THEME_KEY = "spidder-site-preview-theme";

const listeners = new Set<() => void>();
let cached: PreviewTheme | null = null;

function read(): PreviewTheme {
  if (cached) return cached;
  try {
    cached = localStorage.getItem(PREVIEW_THEME_KEY) === "dark" ? "dark" : "light";
  } catch {
    cached = "light";
  }
  return cached;
}

/** Show `theme` in every preview, and keep it for the next page. */
export function setPreviewTheme(theme: PreviewTheme) {
  if (theme === read()) return;
  cached = theme;
  try {
    localStorage.setItem(PREVIEW_THEME_KEY, theme);
  } catch {
    // Storage blocked: the previews still switch, for this page.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab's pick.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== PREVIEW_THEME_KEY) return;
    cached = null;
    listener();
  };
  addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    removeEventListener("storage", onStorage);
  };
}

/** The previews' theme. The server's HTML is light; a kept pick of dark shows once the page runs. */
export function usePreviewTheme(): PreviewTheme {
  return useSyncExternalStore(subscribe, read, () => "light");
}
