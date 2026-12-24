"use client";

import { useRef } from "react";
import { PreviewThemeSwitch } from "@/components/live/PreviewThemeSwitch";
import { usePreviewTheme, useThemedFrame } from "@/lib/preview-theme";

/**
 * A component preview built as a page of its own, with `spidder build`, and shown in a frame, as LiveExample shows
 * one in place. For a component that changes the page it is on: ThemeToggle turns the whole page dark, which on
 * this site would be the site. The switch in the header and a ThemeToggle in the page move each other.
 */
export function FramedExample({ src, title, height = 360 }: { src: string; title: string; height?: number }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const onLoad = useThemedFrame(frame);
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
        <PreviewThemeSwitch />
      </div>
      <iframe
        ref={frame}
        src={src}
        title={title}
        onLoad={onLoad}
        style={{ height }}
        className={dark ? "block w-full bg-[#09090b]" : "block w-full bg-[#fafafa]"}
      />
    </div>
  );
}
