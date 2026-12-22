/**
 * The steps of /docs/how-it-works, in reading order. The page renders one section per step, with the id
 * `how-<id>`, and the explorer beside it lights up the step whose section is on screen.
 */
export const howSteps = [
  { id: "write", label: "Write" },
  { id: "parse", label: "Parse" },
  { id: "analyse", label: "Analyse" },
  { id: "ir", label: "IR" },
  { id: "generate", label: "Generate" },
  { id: "mount", label: "Mount" },
  { id: "click", label: "Click" },
] as const;

export type HowStepId = (typeof howSteps)[number]["id"];

export const howAnchor = (id: HowStepId) => `how-${id}`;
