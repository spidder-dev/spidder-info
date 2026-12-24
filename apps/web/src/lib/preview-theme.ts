"use client";

import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";

/**
 * The theme the live previews show, apart from the site's own theme: spidder.ui's components, each in its own
 * box, and the Cookbook's recipes, each a built app in a frame. Light until a visitor picks dark; the pick is
 * kept, so the next page's previews start in it, and every preview on a page follows it.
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

/**
 * Call `show` with each new pick, made on this page or in another tab; not with the pick a page starts with.
 * For a preview that is a page of its own, which shows that one from its first paint. Returns the way to stop.
 */
export function watchPreviewTheme(show: (theme: PreviewTheme) => void): () => void {
  return subscribe(() => show(read()));
}

/** The previews' theme. The server's HTML is light; a kept pick of dark shows once the page runs. */
export function usePreviewTheme(): PreviewTheme {
  return useSyncExternalStore(subscribe, read, () => "light");
}

/** A built page's window: spidder's head script gives it `__spidderTheme`, which shows a theme and keeps it. */
type ThemedWindow = Window & { __spidderTheme?: (choice: "light" | "dark" | "auto") => void };

/** Moves the pick when the page in `frame` switches its own theme. Once per page: `watched` holds the ones done. */
function watchFrame(frame: HTMLIFrameElement | null, watched: WeakSet<Document>) {
  const page = frame?.contentWindow as ThemedWindow | null | undefined;
  if (!page?.__spidderTheme || watched.has(page.document)) return;
  watched.add(page.document);
  page.addEventListener("spidder-theme", () =>
    setPreviewTheme(page.document.documentElement.dataset.theme === "dark" ? "dark" : "light"),
  );
}

/**
 * Keeps a frame that holds a `spidder build` page in step with the previews' theme, both ways: a new pick reaches
 * the page through its `__spidderTheme`, and the page's own switch, such as a ThemeToggle in it, moves the pick.
 * The page shows the pick from its first paint by itself (compile-demos.sh adds the line that does). Returns the
 * frame's `onLoad`.
 */
export function useThemedFrame(frame: RefObject<HTMLIFrameElement | null>): () => void {
  // Only a new pick goes to the page: during hydration, usePreviewTheme() is still the server's "light".
  useEffect(
    () => watchPreviewTheme((theme) => (frame.current?.contentWindow as ThemedWindow | null)?.__spidderTheme?.(theme)),
    [frame],
  );
  const watched = useRef(new WeakSet<Document>());
  // The frame can finish loading before the page around it hydrates, and then its load event has already gone by.
  useEffect(() => {
    if (frame.current?.contentDocument?.readyState === "complete") watchFrame(frame.current, watched.current);
  }, [frame]);
  return () => watchFrame(frame.current, watched.current);
}
