"use client";

import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { useEffect } from "react";
import { SpiderLogo } from "@/components/brand/SpiderLogo";

const REST = 210;

/**
 * The mark, hanging on a thread. It drops in on load, sways toward the
 * pointer, lets out more thread as the page scrolls, and climbs back up
 * when clicked.
 */
export function HangingSpider() {
  const reduce = useReducedMotion();
  const drop = useSpring(reduce ? REST : 0, { stiffness: 42, damping: 9, mass: 1.1 });
  const tilt = useMotionValue(0);
  const sway = useSpring(tilt, { stiffness: 18, damping: 3.2 });
  const { scrollY } = useScroll();
  const extra = useTransform(scrollY, [0, 700], [0, 160], { clamp: true });
  const length = useTransform(() => drop.get() + extra.get());

  useEffect(() => {
    const timer = setTimeout(() => drop.set(REST), 450);
    if (reduce) return () => clearTimeout(timer);

    const onMove = (event: PointerEvent) => {
      const offset = event.clientX / window.innerWidth - 0.95;
      tilt.set(Math.max(-9, Math.min(9, offset * 26)));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointermove", onMove);
    };
  }, [drop, tilt, reduce]);

  const climb = () => {
    drop.set(40);
    setTimeout(() => drop.set(REST), 700);
  };

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute top-0 right-[4.5%] z-10 hidden w-20 origin-top lg:block"
      style={{ rotate: reduce ? 0 : sway }}
    >
      <motion.div
        className="mx-auto w-px bg-gradient-to-b from-white/0 via-white/25 to-white/45"
        style={{ height: length }}
      />
      <button
        type="button"
        tabIndex={-1}
        onClick={climb}
        className="pointer-events-auto mx-auto -mt-2.5 block w-16 cursor-pointer"
      >
        <motion.span
          className="block"
          animate={reduce ? undefined : { y: [0, 3, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
        >
          {/* Hung by the spinnerets: abdomen up. */}
          <SpiderLogo className="text-silk w-16 rotate-180 drop-shadow-[0_0_22px_rgba(228,12,28,0.45)]" />
        </motion.span>
      </button>
    </motion.div>
  );
}
