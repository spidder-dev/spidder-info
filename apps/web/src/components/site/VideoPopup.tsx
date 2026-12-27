"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const VIDEO_ID = "Yg49TKp4JcU";
/** How long the popup stays, and how long after the page opens it slides in. */
const STAYS_MS = 5000;
const APPEARS_AFTER_MS = 1200;
/** Set once the popup has been shown, so it appears once per visit and not on every page. */
const SEEN_KEY = "spidder-video-popup-seen";
/** Sent on the window to open the player from anywhere on the site. */
const WATCH_EVENT = "spidder:watch-video";

/**
 * The launch video, offered in a small popup that slides in from the right when someone opens the site and leaves
 * by itself. A line shows the time left; it waits while the pointer or the keyboard focus is on the popup.
 * Nothing loads from YouTube until someone chooses to watch.
 */
export function VideoPopup() {
  const [shown, setShown] = useState(false);
  const [playing, setPlaying] = useState(false);
  const still = useReducedMotion();

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SEEN_KEY)) return;
    } catch {
      // No storage: show it, as on a first visit.
    }
    const timer = setTimeout(() => {
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {}
      setShown(true);
    }, APPEARS_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const watch = () => {
      setShown(false);
      setPlaying(true);
    };
    window.addEventListener(WATCH_EVENT, watch);
    return () => window.removeEventListener(WATCH_EVENT, watch);
  }, []);

  const away = still ? { opacity: 0 } : { opacity: 0, x: "calc(100% + 32px)" };
  return (
    <>
      <AnimatePresence>
        {shown && (
          <motion.aside
            key="popup"
            aria-label="Launch video"
            initial={away}
            animate={still ? { opacity: 1 } : { opacity: 1, x: 0 }}
            exit={away}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="fixed right-3 bottom-3 left-3 z-40 sm:left-auto sm:w-[336px] lg:right-5 lg:bottom-5 lg:w-[264px]"
          >
            <Offer onWatch={watchVideo} onClose={() => setShown(false)} />
          </motion.aside>
        )}
      </AnimatePresence>
      {playing && <Player onClose={() => setPlaying(false)} />}
    </>
  );
}

/** Opens the player. */
function watchVideo() {
  window.dispatchEvent(new Event(WATCH_EVENT));
}

/** Opens the launch video from a page, for whoever missed the popup. */
export function WatchVideoButton({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <button type="button" onClick={watchVideo} className={className}>
      {children}
    </button>
  );
}

/** The popup's card: the video's picture above the words on wide screens, a small tile beside them on others. */
function Offer({ onWatch, onClose }: { onWatch: () => void; onClose: () => void }) {
  const card = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    let left = STAYS_MS;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      // Frames stop in a background tab: the cap keeps that time from counting.
      const passed = Math.min(Math.max(now - last, 0), 1000);
      last = now;
      if (!card.current?.matches(":hover, :focus-within")) left -= passed;
      if (line.current) line.current.style.transform = `scaleX(${Math.max(left / STAYS_MS, 0)})`;
      if (left <= 0) close.current();
      else frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div
      ref={card}
      className="relative overflow-hidden rounded-[14px] border border-white/[0.12] bg-ink-900 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.55)]"
    >
      <button
        type="button"
        onClick={onWatch}
        className="flex w-full cursor-pointer items-center gap-3 p-2.5 pr-10 pb-3 text-left -outline-offset-2! lg:block lg:p-0"
      >
        <span className="relative hidden aspect-video overflow-hidden bg-[#09090c] lg:block">
          {/* Enlarged, so the picture's own words and play button can be read at this size. */}
          <Image
            src="/launch/video-thumb.jpg"
            alt=""
            fill
            sizes="344px"
            className="origin-[50%_56%] scale-130 object-cover"
          />
        </span>
        <WebTile className="h-[59px] w-[104px] shrink-0 rounded-lg lg:hidden" />
        <span className="block lg:px-3.5 lg:pt-[11px] lg:pb-3.5">
          <span className="block text-[14px] leading-snug font-semibold text-silk">See spidder in action</span>
          <span className="mt-0.5 block text-[12.5px] leading-snug text-silk-2">Watch the 4-minute video</span>
        </span>
      </button>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute top-1.5 right-1.5 flex size-7 cursor-pointer items-center justify-center rounded-lg text-silk-3 transition-colors hover:text-silk lg:top-2 lg:right-2 lg:bg-black/60 lg:text-[#fff] lg:hover:bg-black lg:hover:text-[#fff]"
      >
        <X aria-hidden className="size-4" />
      </button>
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-white/[0.08]">
        <div ref={line} className="h-full origin-left bg-venom" />
      </div>
    </div>
  );
}

const SPOKES = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6);
const at = (radius: number, angle: number) =>
  `${(52 + radius * Math.cos(angle)).toFixed(1)} ${(29.5 + radius * Math.sin(angle)).toFixed(1)}`;
const WEB = [
  ...SPOKES.map((angle) => `M52 29.5L${at(90, angle)}`),
  ...[22, 36, 52].map((radius) => `M${SPOKES.map((angle) => at(radius, angle)).join("L")}Z`),
].join("");

/** A play button on a web: the video's picture is unreadable at this size. */
function WebTile({ className }: { className: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 104 59"
      className={`bg-[radial-gradient(circle,#5a0a12,#16060a_75%)] ${className}`}
    >
      <path d={WEB} fill="none" stroke="#ff3344" strokeOpacity="0.28" strokeWidth="0.7" />
      <circle cx="52" cy="29.5" r="14" className="fill-venom" />
      <path d="M49 24.7l8 4.8-8 4.8z" fill="#fff" />
    </svg>
  );
}

/** The video in a large window over the page, in YouTube's privacy-enhanced (no-cookie) player. */
function Player({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const { overflow, scrollbarGutter } = root.style;
    // The page behind stays where it is, and keeps its width without the scrollbar.
    if (window.innerWidth > root.clientWidth) root.style.scrollbarGutter = "stable";
    root.style.overflow = "hidden";
    dialog.current?.showModal();
    return () => {
      root.style.overflow = overflow;
      root.style.scrollbarGutter = scrollbarGutter;
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label="spidder in four minutes"
      data-lenis-prevent
      onClose={onClose}
      onClick={(event) => {
        // Only the backdrop is the dialog itself; its contents are inside the box below.
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="m-auto w-[min(1024px,calc(100vw-24px),calc((100dvh-140px)*16/9))] max-w-none overflow-visible bg-transparent backdrop:bg-black/80 light-page:backdrop:bg-[#000]/80"
    >
      <div>
        <div className="mb-2 flex justify-end">
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="Close the video"
            className="flex size-10 cursor-pointer items-center justify-center rounded-lg bg-[#1a1a21] text-[#fff] transition-colors hover:bg-[#25252e]"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
        <iframe
          className="aspect-video w-full rounded-xl bg-[#000]"
          src={`https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&rel=0`}
          title="spidder in four minutes"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
        <p className="mt-3 text-center text-[13.5px] text-[#a8a8b3]">
          Prefer YouTube?{" "}
          <a href={`https://youtu.be/${VIDEO_ID}`} className="text-[#f4f4f5] underline underline-offset-4">
            Watch it there
          </a>
          .
        </p>
      </div>
    </dialog>
  );
}
