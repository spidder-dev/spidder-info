import { Reveal } from "@/components/site/Reveal";
import { SectionHeading } from "@/components/site/SectionHeading";
import { readDemo } from "@/lib/demos";
import { ErrorTerminal, type CapturedError } from "./ErrorTerminal";

const cases = [
  { id: "typo", label: "A typo", file: "typo.py" },
  { id: "mutation", label: "Mutating state", file: "mutation.py" },
  { id: "statement_if", label: "Returning from an if", file: "statement_if.py" },
];

export async function CompilerErrors() {
  const errors: CapturedError[] = await Promise.all(
    cases.map(async (c) => ({ ...c, output: (await readDemo(`public/live/errors/${c.id}.txt`)).trimEnd() })),
  );

  return (
    <section className="relative py-28 sm:py-36">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] [&>*]:min-w-0">
        <SectionHeading eyebrow="Honest errors" title="Mistakes stop at build time, with a line number.">
          <p>
            spidder accepts a deliberately small part of Python. Anything outside it is rejected with the file, line and
            column, and a suggested fix. It is never quietly miscompiled.
          </p>
          <p className="mt-4 text-[14px] text-silk-3">
            These messages are real compiler output, captured when this site was built.
          </p>
        </SectionHeading>
        <Reveal delay={0.1}>
          <ErrorTerminal errors={errors} />
        </Reveal>
      </div>
    </section>
  );
}
