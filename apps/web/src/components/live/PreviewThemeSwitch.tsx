"use client";

import clsx from "clsx";
import { Moon, Sun } from "lucide-react";
import { setPreviewTheme, usePreviewTheme, type PreviewTheme } from "@/lib/preview-theme";

const choices = [
  { theme: "light", label: "Light", icon: Sun },
  { theme: "dark", label: "Dark", icon: Moon },
] as const satisfies readonly { theme: PreviewTheme; label: string; icon: typeof Sun }[];

/**
 * Light or dark, for the previews only: the site's own theme stays as it is. The pick shows on every preview
 * on the page and is kept for the next one. Sits in a preview's dark header bar, and in a recipe's toolbar.
 */
export function PreviewThemeSwitch({ className }: { className?: string }) {
  const shown = usePreviewTheme();
  return (
    <div
      role="group"
      aria-label="Preview theme"
      className={clsx("flex shrink-0 items-center rounded-md border border-white/10 p-0.5", className)}
    >
      {choices.map(({ theme, label, icon: Icon }) => {
        const on = theme === shown;
        return (
          <button
            key={theme}
            type="button"
            aria-pressed={on}
            title={on ? `The preview is ${theme}` : `Show the preview ${theme}`}
            onClick={() => setPreviewTheme(theme)}
            className={clsx(
              "flex h-6 items-center gap-1 rounded-[5px] px-1.5 text-[11.5px] transition-colors",
              "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-venom-bright",
              on ? "bg-white/10 text-silk" : "text-silk-3 hover:text-silk-2",
            )}
          >
            <Icon aria-hidden className="size-3.5" />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
