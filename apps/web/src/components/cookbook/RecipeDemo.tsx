"use client";

import clsx from "clsx";
import { ArrowLeft, ArrowRight, Check, Copy, Download, ExternalLink, Monitor, RotateCcw, Smartphone, Tablet } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { PreviewThemeSwitch } from "@/components/live/PreviewThemeSwitch";
import { setPreviewTheme, usePreviewTheme, watchPreviewTheme } from "@/lib/preview-theme";

const allTabs = [
  { id: "preview", label: "Preview" },
  { id: "code", label: "Code" },
  { id: "tests", label: "Tests" },
  { id: "server", label: "Server" },
] as const;
type TabId = (typeof allTabs)[number]["id"];

/** A change of address in a Router recipe's frame, as its frame.html reports it. */
type RouterChange = { kind: "load" | "push" | "replace" | "pop"; key: string | null; at: string };

/** A built page's window: spidder's head script gives it `__spidderTheme`, which shows a theme and keeps it. */
type ThemedWindow = Window & { __spidderTheme?: (choice: "light" | "dark" | "auto") => void };

/** A request the recipe's stand-in server answered, as its page reports it. */
type Logged = { id: number; method: string; path: string; body: string; status: string };

/** The widths the preview can take. A frame has a viewport of its own, so the app's breakpoints respond as they would on the device. */
const devices = [
  { id: "desktop", label: "Desktop", icon: Monitor, width: null },
  { id: "tablet", label: "Tablet", icon: Tablet, width: 768 },
  { id: "phone", label: "Phone", icon: Smartphone, width: 375 },
] as const;
type DeviceId = (typeof devices)[number]["id"];

/**
 * A recipe running as `spidder build` made it, in a frame, with its code and tests a tab away.
 * The frame loads only when it scrolls near the screen.
 */
export function RecipeDemo({
  title,
  page,
  height,
  source,
  file,
  code,
  tests,
  server,
  router,
}: {
  title: string;
  /** The built app's index.html under /live/cookbook, or frame.html#/ for a recipe with a Router. */
  page: string;
  /** The frame's height in pixels. */
  height: number;
  /** app.py, for Copy. */
  source: string;
  /** app.py as a file, for Download. */
  file: string;
  /** app.py, highlighted. */
  code: ReactNode;
  /** The tests and their output, highlighted. */
  tests: ReactNode;
  /** server.py, highlighted, for a recipe that talks to a server. Its preview answers from a stand-in. */
  server?: ReactNode;
  /** The recipe has a Router: the preview gets an address bar, with Back and Forward, that follows the frame's address. */
  router?: boolean;
}) {
  const tabs = allTabs.filter((t) => t.id !== "server" || server);
  const [tab, setTab] = useState<TabId>("preview");
  const [device, setDevice] = useState<DeviceId>("desktop");
  const [run, setRun] = useState(0);
  const [copied, setCopied] = useState(false);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();
  const width = devices.find((d) => d.id === device)!.width;

  // The stand-in server in the frame: how the network behaves, and what it was asked.
  const frame = useRef<HTMLIFrameElement>(null);

  // Light or dark, as the previews are switched (PreviewThemeSwitch). The page itself shows the pick from its
  // first paint (compile-demos.sh adds the line that does); a switch after that reaches it through
  // __spidderTheme. A recipe that switches its own theme moves the switch with it.
  const shown = usePreviewTheme();
  // Only a new pick goes to the page: during hydration `shown` is still the server's "light".
  useEffect(
    () => watchPreviewTheme((theme) => (frame.current?.contentWindow as ThemedWindow | null)?.__spidderTheme?.(theme)),
    [],
  );
  const watched = useRef(new WeakSet<Document>());
  const onFrameLoad = useCallback(() => {
    const page = frame.current?.contentWindow as ThemedWindow | null;
    if (!page?.__spidderTheme || watched.current.has(page.document)) return;
    watched.current.add(page.document);
    page.addEventListener("spidder-theme", () =>
      setPreviewTheme(page.document.documentElement.dataset.theme === "dark" ? "dark" : "light"),
    );
  }, []);
  // The frame can finish loading before this page hydrates, and then its load event has already gone by.
  useEffect(() => {
    if (frame.current?.contentDocument?.readyState === "complete") onFrameLoad();
  }, [onFrameLoad]);
  const [network, setNetwork] = useState({ slow: false, down: false });
  const [log, setLog] = useState<Logged[]>([]);
  const send = useCallback((settings: { slow: boolean; down: boolean }) => {
    frame.current?.contentWindow?.postMessage({ standin: settings }, location.origin);
  }, []);
  useEffect(() => {
    if (!server) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.standinReady) send(network);
      const entry = event.data?.standinLog as Partial<Logged> | undefined;
      if (entry)
        setLog((all) =>
          all.some((e) => e.id === entry.id)
            ? all.map((e) => (e.id === entry.id ? { ...e, ...entry } : e))
            : [...all.slice(-5), entry as Logged],
        );
    };
    addEventListener("message", onMessage);
    return () => removeEventListener("message", onMessage);
  }, [server, network, send]);
  // A Router recipe's address, and the frame's own history, from what its frame.html reports.
  const [address, setAddress] = useState("/");
  const [typed, setTyped] = useState<string | null>(null);
  const [visits, setVisits] = useState<{ entries: (string | null)[]; at: number }>({ entries: [null], at: 0 });
  useEffect(() => {
    if (!router) return;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== location.origin || event.source !== frame.current?.contentWindow) return;
      const change = event.data?.routerAt as RouterChange | undefined;
      if (!change) return;
      setAddress(change.at);
      setTyped(null);
      setVisits(({ entries, at }) => {
        if (change.kind === "load") return { entries: [change.key], at: 0 };
        if (change.kind === "push") return { entries: [...entries.slice(0, at + 1), change.key], at: at + 1 };
        if (change.kind === "replace") return { entries: entries.map((e, i) => (i === at ? change.key : e)), at };
        const found = entries.findIndex((e) => e !== null && e === change.key);
        return { entries, at: found === -1 ? at : found };
      });
    };
    addEventListener("message", onMessage);
    return () => removeEventListener("message", onMessage);
  }, [router]);
  /** Open the frame at a path afresh, as typing an address does. */
  const go = (path: string) => {
    const to = path.startsWith("/") ? path : `/${path}`;
    frame.current?.contentWindow?.location.replace(`${page.split("#")[0]}#${to}`);
  };

  const change = (next: { slow: boolean; down: boolean }) => {
    setNetwork(next);
    send(next);
  };

  const onTabKey = (event: KeyboardEvent, index: number) => {
    const last = tabs.length - 1;
    const to = { ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index === 0 ? last : index - 1, Home: 0, End: last }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    setTab(tabs[to].id);
    tabRefs.current[to]?.focus();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(source);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked: the Code tab's text is still selectable.
    }
  };

  const tool =
    "flex size-8 items-center justify-center rounded-md text-silk-3 transition-colors hover:bg-white/[0.06] hover:text-silk focus-visible:outline-2 focus-visible:outline-venom-bright";

  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-ink-900 shadow-[0_40px_120px_-60px_rgba(0,0,0,0.9)] light:shadow-[0_30px_80px_-50px_rgba(0,0,0,0.25)]">
      <div className="flex h-12 items-center justify-between gap-2 border-b border-white/[0.07] pr-2 pl-1.5">
        <div role="tablist" aria-label={`${title}: views`} className="flex items-center gap-0.5">
          {tabs.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-${t.id}-tab`}
              aria-selected={tab === t.id}
              aria-controls={`${id}-${t.id}`}
              tabIndex={tab === t.id ? 0 : -1}
              onClick={() => setTab(t.id)}
              onKeyDown={(e) => onTabKey(e, i)}
              className={clsx(
                "relative h-8 rounded-md px-3 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-venom-bright",
                tab === t.id ? "bg-white/[0.07] text-silk" : "text-silk-3 hover:text-silk-2",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          {tab === "preview" && (
            <>
              <PreviewThemeSwitch className="mr-1" />
              <div role="radiogroup" aria-label="Preview width" className="mr-1 hidden items-center rounded-lg border border-white/[0.07] p-0.5 md:flex">
                {devices.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    role="radio"
                    aria-checked={device === d.id}
                    aria-label={d.label}
                    title={d.width ? `${d.label}, ${d.width} px` : d.label}
                    onClick={() => setDevice(d.id)}
                    className={clsx(
                      "flex size-7 items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-venom-bright",
                      device === d.id ? "bg-white/[0.08] text-silk" : "text-silk-3 hover:text-silk-2",
                    )}
                  >
                    <d.icon className="size-3.5" />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setRun((n) => n + 1);
                  setLog([]);
                }}
                aria-label="Start again"
                title="Start again"
                className={tool}
              >
                <RotateCcw className="size-3.5" />
              </button>
              <a href={page} target="_blank" rel="noopener" aria-label="Open in a new tab" title="Open in a new tab" className={tool}>
                <ExternalLink className="size-3.5" />
              </a>
              <span aria-hidden className="mx-1 h-4 w-px bg-white/[0.08]" />
            </>
          )}
          <button type="button" onClick={copy} aria-label={copied ? "Copied app.py" : "Copy app.py"} title="Copy app.py" className={tool}>
            {copied ? <Check className="size-3.5 text-venom-bright" /> : <Copy className="size-3.5" />}
          </button>
          <a href={file} download="app.py" aria-label="Download app.py" title="Download app.py" className={tool}>
            <Download className="size-3.5" />
          </a>
        </div>
      </div>

      <div
        role="tabpanel"
        id={`${id}-preview`}
        aria-labelledby={`${id}-preview-tab`}
        hidden={tab !== "preview"}
        className={clsx(
          "[background-size:16px_16px]",
          shown === "dark"
            ? "bg-zinc-900 bg-[radial-gradient(#3f3f46_1px,transparent_1px)]"
            : "bg-[#f4f4f5] bg-[radial-gradient(#d4d4d8_1px,transparent_1px)]",
        )}
      >
        <div className="flex justify-center transition-[padding] duration-300" style={{ padding: width ? "20px 16px" : 0 }}>
          <div
            style={{ width: width ?? "100%" }}
            className={clsx(
              "max-w-full overflow-hidden transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
              width && "rounded-xl border border-zinc-200 shadow-[0_20px_50px_-30px_rgba(0,0,0,0.35)]",
            )}
          >
            {router && (
              <div className="flex items-center gap-1 border-b border-zinc-200 bg-white px-2 py-1.5">
                <button
                  type="button"
                  aria-label="Back"
                  disabled={visits.at === 0}
                  onClick={() => frame.current?.contentWindow?.history.back()}
                  className="grid size-7 place-items-center rounded-md text-zinc-600 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-red-600 disabled:opacity-35 disabled:hover:bg-transparent"
                >
                  <ArrowLeft className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label="Forward"
                  disabled={visits.at >= visits.entries.length - 1}
                  onClick={() => frame.current?.contentWindow?.history.forward()}
                  className="grid size-7 place-items-center rounded-md text-zinc-600 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-red-600 disabled:opacity-35 disabled:hover:bg-transparent"
                >
                  <ArrowRight className="size-4" />
                </button>
                <form
                  className="ml-1 flex min-w-0 flex-1 items-center rounded-md bg-zinc-100 px-2.5 font-mono text-[12.5px] focus-within:outline-2 focus-within:outline-red-600"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (typed !== null) go(typed);
                  }}
                >
                  <span className="shrink-0 text-zinc-500">your-app.com</span>
                  <input
                    aria-label="Address: type a path and press Enter"
                    value={typed ?? address}
                    onChange={(e) => setTyped(e.target.value)}
                    onBlur={() => setTyped(null)}
                    spellCheck={false}
                    autoComplete="off"
                    className="min-w-0 flex-1 bg-transparent py-1 text-zinc-900 outline-none"
                  />
                </form>
              </div>
            )}
            <iframe
              key={run}
              ref={frame}
              src={page}
              title={`${title}, running`}
              loading="lazy"
              style={{ height }}
              onLoad={onFrameLoad}
              className={clsx("block w-full", shown === "dark" ? "bg-[#09090b]" : "bg-[#fafafa]")}
            />
          </div>
        </div>
        {server && (
          <div className="keep-dark border-t border-white/[0.07] bg-ink-900">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2.5 text-[12.5px] text-silk-2">
              <span>
                Stand-in server <span className="text-silk-3">· runs in the preview, as server.py would</span>
              </span>
              <label className="ml-auto flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={network.slow}
                  onChange={(e) => change({ ...network, slow: e.target.checked })}
                  className="accent-red-600"
                />
                Slow network
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={network.down}
                  onChange={(e) => change({ ...network, down: e.target.checked })}
                  className="accent-red-600"
                />
                Server down
              </label>
            </div>
            <ol aria-label="Requests" aria-live="polite" className="max-h-40 overflow-y-auto border-t border-white/[0.05] px-4 py-2 font-mono text-[12px]" data-lenis-prevent>
              {log.length === 0 && <li className="py-0.5 text-silk-3">No requests yet.</li>}
              {log.map((e) => (
                <li key={e.id} className="flex items-baseline gap-2 py-0.5">
                  <span className="w-14 shrink-0 text-venom-bright">{e.method}</span>
                  <span className="text-silk">{e.path}</span>
                  {e.body && <span className="min-w-0 truncate text-silk-3">{e.body}</span>}
                  <span className={clsx("ml-auto shrink-0", e.status === "…" ? "text-silk-3" : e.status.startsWith("2") ? "text-emerald-300" : "text-amber-300")}>
                    {e.status}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
      <div role="tabpanel" id={`${id}-code`} aria-labelledby={`${id}-code-tab`} hidden={tab !== "code"} className="keep-dark">
        {code}
      </div>
      <div role="tabpanel" id={`${id}-tests`} aria-labelledby={`${id}-tests-tab`} hidden={tab !== "tests"} className="keep-dark">
        {tests}
      </div>
      {server && (
        <div role="tabpanel" id={`${id}-server`} aria-labelledby={`${id}-server-tab`} hidden={tab !== "server"} className="keep-dark">
          {server}
        </div>
      )}
    </div>
  );
}
