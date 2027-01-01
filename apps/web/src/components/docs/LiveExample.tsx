"use client";

import { useCallback, useState } from "react";
import { LiveSpidder } from "@/components/live/LiveSpidder";
import { PreviewThemeSwitch } from "@/components/live/PreviewThemeSwitch";
import { usePreviewTheme } from "@/lib/preview-theme";

/** A compiled module running in the docs, with a running count of the DOM writes it makes. */
export function LiveExample({
  src,
  exportName,
  title,
  bundle = false,
  light = false,
  showWrites = true,
  wide = false,
}: {
  src: string;
  exportName: string;
  title: string;
  /** `src` is a release bundle, with its own runtime inside. */
  bundle?: boolean;
  /**
   * Show the demo on a page of its own colour, for spidder.ui's components: light, or dark with the switch in the
   * header. Without it the demo sits on the site's dark frame.
   */
  light?: boolean;
  /** Show the running count of DOM writes. Off where the count isn't the point. */
  showWrites?: boolean;
  /**
   * Give the demo the frame's whole width, centred, rather than its own. For demos with no width of their own
   * until something loads, such as a video or an image.
   */
  wide?: boolean;
}) {
  const [writes, setWrites] = useState(0);
  const onWrite = useCallback(() => setWrites((w) => w + 1), []);
  const dark = usePreviewTheme() === "dark";

  return (
    <div className="keep-dark my-6 overflow-hidden rounded-xl border border-venom/25 bg-ink-900 shadow-[0_30px_80px_-40px_rgba(228,12,28,0.45)]">
      <div className="flex h-10 items-center justify-between gap-3 border-b border-white/[0.07] px-4">
        <span className="flex min-w-0 items-center gap-2 text-[12.5px] text-silk-2">
          <span className="relative flex size-2 shrink-0">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-venom-bright/70" />
            <span className="relative inline-flex size-2 rounded-full bg-venom-bright" />
          </span>
          <span className="truncate">{title}</span>
        </span>
        <span className="flex shrink-0 items-center gap-3">
          {showWrites && (
            <span className="font-mono text-[11.5px] text-silk-3 tabular-nums">
              {writes} DOM {writes === 1 ? "write" : "writes"}
            </span>
          )}
          {light && <PreviewThemeSwitch />}
        </span>
      </div>
      <div
        className={
          // `transform` makes this the containing block for position: fixed, so a Toast appears in the frame.
          // `spidder-dark` turns on the components' dark: classes inside this box only (globals.css).
          light && dark
            ? "spidder-dark flex min-h-[220px] transform-gpu items-center justify-center bg-zinc-950 px-4 py-12 sm:px-6 text-zinc-100 [color-scheme:dark]"
            : light
            ? "flex min-h-[220px] transform-gpu items-center justify-center bg-zinc-50 px-4 py-12 sm:px-6 text-zinc-900"
            : "flex min-h-[220px] transform-gpu items-center justify-center bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:18px_18px] px-4 py-12 sm:px-6"
        }
      >
        {/* No wider than the frame, so a demo's own max-w-full holds on a phone. */}
        <LiveSpidder
          src={src}
          bundle={bundle}
          exportName={exportName}
          onWrite={onWrite}
          className={wide ? "flex w-full justify-center" : "max-w-full min-w-0"}
        />
      </div>
    </div>
  );
}
