"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { useRef, type CSSProperties, type ReactNode } from "react";

/** A graph whose bars grow together, the first time its top comes into view. */
export function GrowTogether({ className, children }: { className?: string; children: ReactNode }) {
  const graph = useRef<HTMLDivElement>(null);
  const seen = useInView(graph, { once: true, margin: "0px 0px -8% 0px" });
  return (
    <motion.div ref={graph} className={className} initial="flat" animate={seen ? "grown" : "flat"}>
      {children}
    </motion.div>
  );
}

/** One bar in a `GrowTogether`: a column that grows from its foot, or a bar that grows from its left end. */
export function Grow({ from, className, style }: { from: "foot" | "left"; className?: string; style?: CSSProperties }) {
  const still = useReducedMotion();
  const axis = from === "foot" ? "scaleY" : "scaleX";
  return (
    <motion.span
      className={className}
      style={{ ...style, transformOrigin: from === "foot" ? "bottom" : "left" }}
      variants={{ flat: { [axis]: 0 }, grown: { [axis]: 1 } }}
      transition={still ? { duration: 0 } : { duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
    />
  );
}
