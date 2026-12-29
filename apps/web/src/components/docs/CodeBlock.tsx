import clsx from "clsx";
import type { CSSProperties } from "react";
import { highlight, type Lang } from "@/lib/highlight";
import { CopyButton } from "./CopyButton";

type Props = {
  code: string;
  lang: Lang;
  /** Shown in the header: a file name, or what the block is. */
  title?: string;
  /** 1-based lines to mark in red. */
  mark?: number[];
  numbers?: boolean;
  /** The first line's number, for an excerpt of a longer file. */
  start?: number;
  className?: string;
};

const langLabel: Record<Lang, string> = { python: "Python", javascript: "JavaScript", tsx: "TSX", bash: "Shell", yaml: "YAML", lua: "Lua", toml: "TOML", text: "Output" };

/** A highlighted, copyable code block in the site's style. */
export async function CodeBlock({ code, lang, title, mark, numbers = lang !== "bash", start = 1, className }: Props) {
  const html = await highlight(code, lang, mark);
  return (
    <div className={clsx("keep-dark my-6 overflow-hidden rounded-xl border border-white/[0.08] bg-ink-900", className)}>
      <div className="flex h-10 items-center justify-between gap-3 border-b border-white/[0.07] pr-1.5 pl-4">
        <span className="truncate font-mono text-[12px] text-silk-2">{title ?? langLabel[lang]}</span>
        <div className="flex items-center gap-2">
          {title && <span className="hidden font-mono text-[11px] text-silk-3 sm:inline">{langLabel[lang]}</span>}
          <CopyButton text={code.replace(/\n+$/, "")} />
        </div>
      </div>
      <div
        className={clsx("code-block", !numbers && "no-numbers")}
        style={start === 1 ? undefined : ({ "--line-start": start - 1 } as CSSProperties)}
        data-lenis-prevent-horizontal
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
