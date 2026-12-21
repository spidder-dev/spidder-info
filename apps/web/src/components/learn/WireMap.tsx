import clsx from "clsx";

type Wire = { target: string; line: string; where?: string };
type LiveValue = { name: string; kind: string; line: string; wires: Wire[]; notes: string[] };
type Component = { name: string; line: string; values: LiveValue[] };
type Report = { file: string; components: Component[]; summary: string[] };

/**
 * Parse `spidder explain` output. The format is line-oriented:
 *
 *   file.py
 *
 *   Name (line 5)
 *     value  state, line 6
 *       → text in <h1>      line 11  (while <div> shows)
 *       · a note
 *
 *   1 component · 1 live value · 1 wire
 */
export function parseExplain(text: string): Report | null {
  const lines = text.split("\n");
  const report: Report = { file: lines[0]?.trim() ?? "", components: [], summary: [] };
  let component: Component | undefined;
  let value: LiveValue | undefined;

  for (const raw of lines.slice(1)) {
    if (!raw.trim()) continue;
    const header = raw.match(/^(\S+) \(line (\d+)\)$/);
    // A name may be several, unpacked from one row: "i, item".
    const valueLine = raw.match(/^ {2}(\S+(?:, \S+)*) {2}(.+), line (\d+)$/);
    // The line number is in a column, but a long target pushes it along with a single space.
    const wireLine = raw.match(/^ {4}→ (.+?)\s+line (\d+)(?:\s+\((.+)\))?$/);
    const noteLine = raw.match(/^ {4}· (.+)$/);

    if (header) {
      component = { name: header[1], line: header[2], values: [] };
      report.components.push(component);
      value = undefined;
    } else if (component && /^ {2}no live values/.test(raw)) {
      // Nothing in this component can change; the empty list says so.
    } else if (valueLine && component) {
      value = { name: valueLine[1], kind: valueLine[2], line: valueLine[3], wires: [], notes: [] };
      component.values.push(value);
    } else if (wireLine && value) {
      value.wires.push({ target: wireLine[1].trim(), line: wireLine[2], where: wireLine[3] });
    } else if (noteLine && value) {
      value.notes.push(noteLine[1]);
    } else if (!raw.startsWith(" ")) {
      report.summary.push(raw.trim());
    } else {
      return null; // A line we don't understand: show the raw report instead of guessing.
    }
  }
  return report.components.length ? report : null;
}

function kindStyle(kind: string) {
  if (kind.startsWith("state")) return "border-venom/40 bg-venom/10 text-venom-bright";
  if (kind.startsWith("prop")) return "border-sky-400/30 bg-sky-400/10 text-sky-300";
  if (kind.startsWith("computed")) return "border-emerald-400/30 bg-emerald-400/10 text-emerald-300";
  return "border-amber-400/30 bg-amber-400/10 text-amber-300";
}

/** Render a target like "text in <h1>" with the tag set in code. */
function Target({ text }: { text: string }) {
  return (
    <>
      {text.split(/(<[^>]+>|`[^`]+`)/).map((part, i) =>
        /^[<`]/.test(part) ? (
          <code key={i} className="font-mono text-[0.92em] text-silk">
            {part.replace(/`/g, "")}
          </code>
        ) : (
          part
        ),
      )}
    </>
  );
}

/** The live values in a file and the wires each one writes, drawn from `spidder explain`. */
export function WireMap({ explain, title }: { explain: string; title?: string }) {
  const report = parseExplain(explain);

  return (
    <figure className="keep-dark my-6 overflow-hidden rounded-xl border border-white/[0.08] bg-ink-900">
      <figcaption className="flex h-10 items-center justify-between gap-3 border-b border-white/[0.07] px-4">
        <span className="truncate font-mono text-[12px] text-silk-2">
          <span className="text-venom-bright">$</span> spidder explain {report?.file ?? ""}
        </span>
        <span className="hidden shrink-0 text-[11.5px] text-silk-3 sm:inline">{title ?? "live values and their wires"}</span>
      </figcaption>

      {report ? (
        <div className="flex flex-col gap-5 p-4 sm:p-5">
          {report.components.map((c) => (
            <div key={c.name}>
              <p className="text-[13px] font-semibold text-silk">
                {c.name} <span className="font-mono text-[11.5px] font-normal text-silk-3">line {c.line}</span>
              </p>
              {c.values.length === 0 ? (
                <p className="mt-2 text-[13px] text-silk-3">No live values: everything here is built once and never written again.</p>
              ) : (
                <ul className="mt-2.5 flex flex-col gap-2.5">
                  {c.values.map((v) => (
                    <li key={v.name + v.line} className="grid gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 sm:grid-cols-[170px_minmax(0,1fr)] sm:gap-4">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <code className={clsx("rounded-md border px-1.5 py-px font-mono text-[12.5px]", kindStyle(v.kind))}>{v.name}</code>
                        <span className="text-[11.5px] text-silk-3">
                          {v.kind}, line {v.line}
                        </span>
                      </div>
                      <ul className="flex flex-col gap-1.5">
                        {v.wires.map((w, i) => (
                          <li key={i} className="flex flex-wrap items-baseline gap-x-2 text-[13px] text-silk-2">
                            <span className="text-venom-bright" aria-hidden>
                              →
                            </span>
                            <span>
                              <Target text={w.target} />
                            </span>
                            <span className="font-mono text-[11px] text-silk-3">line {w.line}</span>
                            {w.where && <span className="text-[11.5px] text-silk-3">({w.where})</span>}
                          </li>
                        ))}
                        {v.notes.map((n) => (
                          <li key={n} className="text-[13px] text-amber-300/90">
                            · {n}
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
          <div className="border-t border-white/[0.06] pt-3 text-[12.5px] leading-relaxed text-silk-3">
            {report.summary.map((s) => (
              <p key={s}>{s}</p>
            ))}
          </div>
        </div>
      ) : null}

      <details className={clsx("group border-white/[0.06]", report && "border-t")} open={!report}>
        <summary className="cursor-pointer list-none px-4 py-2.5 text-[12px] text-silk-3 hover:text-silk-2">
          <span className="group-open:hidden">Show the raw output</span>
          <span className="hidden group-open:inline">Raw output</span>
        </summary>
        <pre className="overflow-x-auto px-4 pb-4 font-mono text-[12px] leading-[1.7] text-silk-2" data-lenis-prevent-horizontal>
          {explain}
        </pre>
      </details>
    </figure>
  );
}
