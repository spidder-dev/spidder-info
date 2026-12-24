"use client";

import clsx from "clsx";
import { useSyncExternalStore } from "react";
import { CopyButton } from "./CopyButton";

/**
 * Try spidder.ui's accent on the live previews. It sets `--color-accent` on the page, the variable that
 * `accent = "..."` under [tool.spidder] sets in a real build; the library's lighter and darker shades are mixed
 * from it, so they follow. The values are Tailwind v4's own, so a swatch looks as that setting would.
 */
export const accents = [
  { name: "Default", setting: null, value: "oklch(21% 0.006 285.885)" },
  { name: "blue-600", setting: "blue-600", value: "oklch(54.6% 0.245 262.881)" },
  { name: "indigo-600", setting: "indigo-600", value: "oklch(51.1% 0.262 276.966)" },
  { name: "violet-600", setting: "violet-600", value: "oklch(54.1% 0.281 293.009)" },
  { name: "rose-600", setting: "rose-600", value: "oklch(58.6% 0.253 17.585)" },
  { name: "orange-600", setting: "orange-600", value: "oklch(64.6% 0.222 41.116)" },
  { name: "emerald-600", setting: "emerald-600", value: "oklch(59.6% 0.145 163.225)" },
  { name: "teal-600", setting: "teal-600", value: "oklch(60% 0.118 184.704)" },
] as const;

type Accent = (typeof accents)[number];

let current: Accent = accents[0];
const listeners = new Set<() => void>();

function pick(accent: Accent) {
  current = accent;
  const root = document.documentElement.style;
  // A preview switched to dark keeps a picked accent, with white on it, as a build with the setting does;
  // without one it shows the default's near-white (globals.css, .spidder-dark).
  const names = ["--color-accent", "--spidder-picked-accent"];
  if (accent.setting) {
    names.forEach((name) => root.setProperty(name, accent.value));
    root.setProperty("--spidder-picked-contrast", "white");
  } else {
    [...names, "--spidder-picked-contrast"].forEach((name) => root.removeProperty(name));
  }
  listeners.forEach((l) => l());
}

function useAccent() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => accents[0],
  );
}

/** A row of swatches; with `showSetting`, also the pyproject.toml line that gives the picked accent. */
export function AccentPicker({ showSetting = false, className }: { showSetting?: boolean; className?: string }) {
  const accent = useAccent();
  const toml = accent.setting
    ? `[tool.spidder]\naccent = "${accent.setting}"`
    : `[tool.spidder]\n# accent = "blue-600"    # near-black unless set`;

  return (
    <div className={clsx("flex flex-col gap-3", className)}>
      <div role="radiogroup" aria-label="Accent colour for the previews" className="flex flex-wrap items-center gap-2">
        {accents.map((a) => {
          const on = a.name === accent.name;
          return (
            <button
              key={a.name}
              type="button"
              role="radio"
              aria-checked={on}
              title={a.setting ? `accent = "${a.setting}"` : "The default accent: near-black"}
              onClick={() => pick(a)}
              className={clsx(
                "group flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-[12px] transition-colors",
                on ? "border-venom/60 bg-venom/10 text-silk" : "border-white/10 text-silk-2 hover:border-white/25",
              )}
            >
              <span
                aria-hidden
                className="size-5 rounded-full ring-1 ring-white/20 ring-inset"
                style={{ background: a.value }}
              />
              <span className="font-mono">{a.name}</span>
            </button>
          );
        })}
      </div>
      {showSetting && (
        <div className="keep-dark overflow-hidden rounded-xl border border-white/[0.08] bg-ink-900">
          <div className="flex h-10 items-center justify-between gap-3 border-b border-white/[0.07] pr-1.5 pl-4">
            <span className="font-mono text-[12px] text-silk-2">pyproject.toml</span>
            <CopyButton text={toml} />
          </div>
          <pre className="overflow-x-auto px-4 py-3 font-mono text-[13px] leading-relaxed text-silk">{toml}</pre>
        </div>
      )}
    </div>
  );
}
