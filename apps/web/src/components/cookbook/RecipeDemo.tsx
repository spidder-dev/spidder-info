"use client";

import clsx from "clsx";
import { Check, Copy, Download, ExternalLink, Monitor, RotateCcw, Smartphone, Tablet } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

const tabs = [
  { id: "preview", label: "Preview" },
  { id: "code", label: "Code" },
  { id: "tests", label: "Tests" },
] as const;
type TabId = (typeof tabs)[number]["id"];

/** The widths the preview can take. A frame has a viewport of its own, so the app's breakpoints respond as they would on the device. */
const devices = [
  { id: "desktop", label: "Desktop", icon: Monitor, width: null },
  { id: "tablet", label: "Tablet", icon: Tablet, width: 768 },
  { id: "phone", label: "Phone", icon: Smartphone, width: 375 },
] as const;
type DeviceId = (typeof devices)[number]["id"];

/**
 * A recipe running as `spidder build` made it, in a frame, with its code and tests a tab away.
 * The frame loads only when it scrolls near the screen.
 */
export function RecipeDemo({
  title,
  page,
  height,
  source,
  file,
  code,
  tests,
}: {
  title: string;
  /** The built app's index.html, under /live/cookbook. */
  page: string;
  /** The frame's height in pixels. */
  height: number;
  /** app.py, for Copy. */
  source: string;
  /** app.py as a file, for Download. */
  file: string;
  /** app.py, highlighted. */
  code: ReactNode;
  /** The tests and their output, highlighted. */
  tests: ReactNode;
}) {
  const [tab, setTab] = useState<TabId>("preview");
  const [device, setDevice] = useState<DeviceId>("desktop");
  const [run, setRun] = useState(0);
  const [copied, setCopied] = useState(false);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();
  const width = devices.find((d) => d.id === device)!.width;

  const onTabKey = (event: KeyboardEvent, index: number) => {
    const last = tabs.length - 1;
    const to = { ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index === 0 ? last : index - 1, Home: 0, End: last }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    setTab(tabs[to].id);
    tabRefs.current[to]?.focus();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(source);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked: the Code tab's text is still selectable.
    }
  };

  const tool =
    "flex size-8 items-center justify-center rounded-md text-silk-3 transition-colors hover:bg-white/[0.06] hover:text-silk focus-visible:outline-2 focus-visible:outline-venom-bright";

  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-ink-900 shadow-[0_40px_120px_-60px_rgba(0,0,0,0.9)] light:shadow-[0_30px_80px_-50px_rgba(0,0,0,0.25)]">
      <div className="flex h-12 items-center justify-between gap-2 border-b border-white/[0.07] pr-2 pl-1.5">
        <div role="tablist" aria-label={`${title}: views`} className="flex items-center gap-0.5">
          {tabs.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-${t.id}-tab`}
              aria-selected={tab === t.id}
              aria-controls={`${id}-${t.id}`}
              tabIndex={tab === t.id ? 0 : -1}
              onClick={() => setTab(t.id)}
              onKeyDown={(e) => onTabKey(e, i)}
              className={clsx(
                "relative h-8 rounded-md px-3 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-venom-bright",
                tab === t.id ? "bg-white/[0.07] text-silk" : "text-silk-3 hover:text-silk-2",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          {tab === "preview" && (
            <>
              <div role="radiogroup" aria-label="Preview width" className="mr-1 hidden items-center rounded-lg border border-white/[0.07] p-0.5 md:flex">
                {devices.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    role="radio"
                    aria-checked={device === d.id}
                    aria-label={d.label}
                    title={d.width ? `${d.label}, ${d.width} px` : d.label}
                    onClick={() => setDevice(d.id)}
                    className={clsx(
                      "flex size-7 items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-venom-bright",
                      device === d.id ? "bg-white/[0.08] text-silk" : "text-silk-3 hover:text-silk-2",
                    )}
                  >
                    <d.icon className="size-3.5" />
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => setRun((n) => n + 1)} aria-label="Start again" title="Start again" className={tool}>
                <RotateCcw className="size-3.5" />
              </button>
              <a href={page} target="_blank" rel="noopener" aria-label="Open in a new tab" title="Open in a new tab" className={tool}>
                <ExternalLink className="size-3.5" />
              </a>
              <span aria-hidden className="mx-1 h-4 w-px bg-white/[0.08]" />
            </>
          )}
          <button type="button" onClick={copy} aria-label={copied ? "Copied app.py" : "Copy app.py"} title="Copy app.py" className={tool}>
            {copied ? <Check className="size-3.5 text-venom-bright" /> : <Copy className="size-3.5" />}
          </button>
          <a href={file} download="app.py" aria-label="Download app.py" title="Download app.py" className={tool}>
            <Download className="size-3.5" />
          </a>
        </div>
      </div>

      <div
        role="tabpanel"
        id={`${id}-preview`}
        aria-labelledby={`${id}-preview-tab`}
        hidden={tab !== "preview"}
        className="bg-[#f4f4f5] bg-[radial-gradient(#d4d4d8_1px,transparent_1px)] [background-size:16px_16px]"
      >
        <div className="flex justify-center transition-[padding] duration-300" style={{ padding: width ? "20px 16px" : 0 }}>
          <iframe
            key={run}
            src={page}
            title={`${title}, running`}
            loading="lazy"
            style={{ height, width: width ?? "100%" }}
            className={clsx(
              "block max-w-full bg-[#fafafa] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
              width && "rounded-xl border border-zinc-200 shadow-[0_20px_50px_-30px_rgba(0,0,0,0.35)]",
            )}
          />
        </div>
      </div>
      <div role="tabpanel" id={`${id}-code`} aria-labelledby={`${id}-code-tab`} hidden={tab !== "code"} className="keep-dark">
        {code}
      </div>
      <div role="tabpanel" id={`${id}-tests`} aria-labelledby={`${id}-tests-tab`} hidden={tab !== "tests"} className="keep-dark">
        {tests}
      </div>
    </div>
  );
}
