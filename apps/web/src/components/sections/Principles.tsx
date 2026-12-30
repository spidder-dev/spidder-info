import { SectionHeading } from "@/components/site/SectionHeading";
import { Reveal } from "@/components/site/Reveal";
import { readCounterSize } from "@/lib/demos";

function Tile({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-ink-900 p-7 transition-colors duration-500 hover:border-white/[0.13] ${className ?? ""}`}
    >
      {children}
    </div>
  );
}

function TileText({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="relative">
      <h3 className="text-[19px] font-semibold tracking-tight">{title}</h3>
      <p className="mt-2.5 max-w-md text-[14.5px] leading-relaxed text-silk-2">{children}</p>
    </div>
  );
}

/** A value wired to the one node that reads it. */
function WiringDiagram() {
  const steps = [
    { label: "count", sub: "signal" },
    { label: "effect", sub: "built once" },
    { label: '"Clicks: 3"', sub: "one text node" },
  ];
  return (
    <div className="relative mt-8 flex items-center gap-0 overflow-x-auto pb-1">
      {steps.map((s, i) => (
        <div key={s.label} className="flex items-center">
          <div
            className={`rounded-xl border px-4 py-3 ${
              i === 2 ? "border-venom/50 bg-venom/[0.08]" : "border-white/10 bg-ink-800"
            }`}
          >
            <div className={`font-mono text-[13px] ${i === 2 ? "text-venom-bright" : "text-silk"}`}>{s.label}</div>
            <div className="mt-0.5 text-[11.5px] text-silk-3">{s.sub}</div>
          </div>
          {i < steps.length - 1 && (
            <div className="relative mx-1 h-px w-10 shrink-0 bg-white/15 sm:w-16">
              <span className="absolute top-1/2 left-0 size-1.5 -translate-y-1/2 rounded-full bg-venom-bright shadow-[0_0_10px_#ff3344] [animation:silk-run_2.4s_ease-in-out_infinite]" />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/** What an update costs: a diff of the tree, or one write. */
function UpdateCost() {
  return (
    <div className="mt-8 grid gap-3 font-mono text-[12.5px]">
      <div className="rounded-xl border border-white/[0.07] bg-ink-850 p-4">
        <div className="text-silk-3">virtual DOM, per update</div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-silk-2">
          <span className="rounded-md bg-white/[0.05] px-2 py-1">re-run component</span>
          <span className="text-silk-3">→</span>
          <span className="rounded-md bg-white/[0.05] px-2 py-1">build new tree</span>
          <span className="text-silk-3">→</span>
          <span className="rounded-md bg-white/[0.05] px-2 py-1">diff</span>
          <span className="text-silk-3">→</span>
          <span className="rounded-md bg-white/[0.05] px-2 py-1">patch</span>
        </div>
      </div>
      <div className="rounded-xl border border-venom/30 bg-venom/[0.06] p-4">
        <div className="text-venom-bright">spidder, per update</div>
        <div className="mt-2 flex items-center gap-2 text-silk">
          <span className="rounded-md bg-venom/15 px-2 py-1">write the node</span>
        </div>
      </div>
    </div>
  );
}

export async function Principles() {
  const [size, unit] = (await readCounterSize()).split(" ");

  return (
    <section className="relative py-28 sm:py-36">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading eyebrow="Why spidder" title="The work happens at build time, so the browser does less.">
          React-style frameworks find out what changed by re-running your component and comparing trees. spidder reads
          your Python before it ships and wires every value straight to the nodes that show it. This is the model behind
          Solid and Leptos, reached from Python.
        </SectionHeading>

        <div className="mt-14 grid gap-4 md:grid-cols-6 [&>*]:min-w-0">
          <Reveal className="md:col-span-4">
            <Tile className="h-full">
              <TileText title="Your component runs once">
                A component is a setup function. It runs once to build the page and connect each value to the nodes
                that read it. After that, a change writes those nodes directly. Nothing re-renders.
              </TileText>
              <WiringDiagram />
            </Tile>
          </Reveal>

          <Reveal className="md:col-span-2" delay={0.08}>
            <Tile className="flex h-full flex-col justify-between">
              <div className="font-mono text-[56px] leading-none font-semibold tracking-tight">
                {size}
                <span className="text-[28px] text-silk-3"> {unit}</span>
              </div>
              <TileText title="A small runtime">
                A counter&apos;s whole release build, gzipped, measured when this site was built. An app ships only the part
                of the runtime it uses.
              </TileText>
            </Tile>
          </Reveal>

          <Reveal className="md:col-span-3" delay={0.04}>
            <Tile className="h-full">
              <TileText title="No virtual DOM">
                There is no tree to build and nothing to diff. The compiler already knows which node each value feeds.
              </TileText>
              <UpdateCost />
            </Tile>
          </Reveal>

          <Reveal className="md:col-span-3" delay={0.12}>
            <Tile className="h-full">
              <TileText title="Output you can read">
                Version 1 emits plain JavaScript, so you can set breakpoints in it in DevTools. Every line traces back
                to a line of your Python.
              </TileText>
              <pre className="keep-dark mt-8 overflow-x-auto rounded-xl border border-white/[0.07] bg-ink-850 p-4 font-mono text-[12.5px] leading-relaxed text-silk-2">
                <span className="text-silk-3">{"// from: p(f\"Clicks: {count}\")"}</span>
                {"\n"}
                <span className="text-venom-bright">__rt.effect</span>
                {"(() => {\n  __txt3.data = "}
                <span className="text-[#e9d8bd]">{'"Clicks: "'}</span>
                {" + __rt.str(count.get());\n});"}
              </pre>
            </Tile>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
