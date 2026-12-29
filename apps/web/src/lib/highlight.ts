import { cacheLife } from "next/cache";
import { createHighlighter, type ThemeRegistration } from "shiki";

/** A theme in the site's palette: silk text, venom keywords. */
const spidderNight: ThemeRegistration = {
  name: "spidder-night",
  type: "dark",
  colors: { "editor.background": "#00000000", "editor.foreground": "#d4d4d8" },
  tokenColors: [
    { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: "#5c5c68", fontStyle: "italic" } },
    {
      scope: ["keyword", "storage", "storage.type", "keyword.control", "keyword.operator.logical", "keyword.operator.new", "keyword.operator.expression"],
      settings: { foreground: "#ff4d5e" },
    },
    { scope: ["entity.name.function.decorator", "punctuation.definition.decorator", "meta.function.decorator"], settings: { foreground: "#ff4d5e" } },
    { scope: ["string", "string.quoted", "punctuation.definition.string"], settings: { foreground: "#e9d8bd" } },
    { scope: ["constant.character.format.placeholder", "meta.fstring", "storage.type.string"], settings: { foreground: "#e9d8bd" } },
    { scope: ["constant.numeric", "constant.language", "support.constant"], settings: { foreground: "#ffb072" } },
    { scope: ["entity.name.function", "support.function", "meta.function-call.generic"], settings: { foreground: "#f4f4f5" } },
    { scope: ["entity.name.type", "entity.name.class", "support.class"], settings: { foreground: "#f4f4f5" } },
    { scope: ["variable.parameter.function-call", "variable.parameter", "meta.attribute"], settings: { foreground: "#a8a8b3" } },
    { scope: ["variable", "variable.other", "meta.definition.variable"], settings: { foreground: "#d4d4d8" } },
    { scope: ["variable.other.property", "support.variable.property", "meta.property"], settings: { foreground: "#c4c4cc" } },
    { scope: ["punctuation", "meta.brace", "keyword.operator"], settings: { foreground: "#8a8a96" } },
    { scope: ["entity.name.tag"], settings: { foreground: "#ff4d5e" } },
    { scope: ["entity.other.attribute-name"], settings: { foreground: "#a8a8b3" } },
  ],
};

/** "text" is what a command prints: shown as it is, in one colour. */
export type Lang = "python" | "javascript" | "tsx" | "bash" | "yaml" | "lua" | "toml" | "text";

let highlighter: ReturnType<typeof createHighlighter> | undefined;

function getHighlighter() {
  highlighter ??= createHighlighter({
    themes: [spidderNight],
    langs: ["python", "javascript", "tsx", "bash", "yaml", "lua", "toml"],
  });
  return highlighter;
}

/**
 * Highlight code to HTML. `mark` lists 1-based lines to mark in red.
 * Cached: the inputs are static, so this runs once per build.
 */
export async function highlight(code: string, lang: Lang, mark: number[] = []): Promise<string> {
  "use cache";
  cacheLife("max");
  const h = await getHighlighter();
  return h.codeToHtml(code.replace(/\n+$/, ""), {
    lang,
    theme: "spidder-night",
    transformers: [
      {
        line(node, line) {
          node.properties["data-line"] = line;
          if (mark.includes(line)) this.addClassToHast(node, "is-marked");
        },
      },
    ],
  });
}

/** 1-based number of the first line containing `needle`. Throws if absent, so stale marks fail the build. */
export function lineOf(code: string, needle: string): number {
  const index = code.split("\n").findIndex((l) => l.includes(needle));
  if (index === -1) throw new Error(`lineOf: "${needle}" not found`);
  return index + 1;
}
