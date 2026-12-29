import clsx from "clsx";
import type { ReactNode } from "react";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { A, C, List, P, Strong } from "@/components/docs/prose";
import type { Block } from "@/lib/changelog";
import { site } from "@/lib/site";

/**
 * **bold**, `code` and [links](url) in one line of the changelog. A relative link, such as
 * STABILITY.md, names a file in the compiler's repository, so it opens there.
 */
export function Inline({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("`") && part.endsWith("`") && part.length > 1) return <C key={i}>{part.slice(1, -1)}</C>;
        if (part.startsWith("**") && part.endsWith("**") && part.length > 4)
          return (
            <Strong key={i}>
              <Inline text={part.slice(2, -2)} />
            </Strong>
          );
        const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (link)
          return (
            <A key={i} href={/^(https?:|\/|#|mailto:)/.test(link[2]) ? link[2] : `${site.github}/blob/main/${link[2]}`}>
              {link[1]}
            </A>
          );
        return part;
      })}
    </>
  );
}

const codeLangs = ["python", "javascript", "tsx", "bash", "toml", "text"] as const;

export function Blocks({ blocks, nested }: { blocks: Block[]; nested?: boolean }) {
  return (
    <>
      {blocks.map((block, i) => {
        if (block.kind === "p") return <P key={i}>{<Inline text={block.text} />}</P>;
        if (block.kind === "code") {
          const lang = codeLangs.find((l) => l === block.lang) ?? "python";
          return <CodeBlock key={i} code={block.code} lang={lang} numbers={false} className="my-3" />;
        }
        return (
          <div key={i} className={clsx(nested && "[&>ul]:my-2")}>
            <List>
              {block.items.map((item, j) => {
                // The item's first paragraph is its text; anything after it (a nested list, code) follows.
                const [first, ...rest] = item[0]?.kind === "p" ? item : [null, ...item];
                return (
                  <li key={j}>
                    {first?.kind === "p" && <Inline text={first.text} />}
                    {rest.length > 0 && <Blocks blocks={rest as Block[]} nested />}
                  </li>
                );
              })}
            </List>
          </div>
        );
      })}
    </>
  );
}

const kindStyle: Record<string, string> = {
  Added: "border-emerald-400/25 bg-emerald-400/[0.06] text-emerald-300",
  Changed: "border-sky-400/25 bg-sky-400/[0.06] text-sky-300",
  Fixed: "border-venom/30 bg-venom/[0.07] text-venom-bright",
};

export function Kind({ title }: { title: string }) {
  return (
    <h3 className="mt-8 mb-1">
      <span
        className={clsx(
          "inline-flex rounded-full border px-2.5 py-0.5 text-[12px] font-medium tracking-wide",
          kindStyle[title] ?? "border-white/10 text-silk-2",
        )}
      >
        {title}
      </span>
    </h3>
  );
}

export function Tag({ children, accent }: { children: ReactNode; accent?: boolean }) {
  return (
    <span
      className={clsx(
        "ml-3 inline-flex translate-y-[-4px] rounded-full border px-2.5 py-0.5 align-middle text-[12px] font-medium tracking-normal",
        accent ? "border-venom/40 bg-venom/[0.08] text-venom-bright" : "border-white/10 text-silk-3",
      )}
    >
      {children}
    </span>
  );
}
