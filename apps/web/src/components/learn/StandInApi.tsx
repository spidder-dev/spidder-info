"use client";

import clsx from "clsx";
import { useEffect, useSyncExternalStore } from "react";
import { LiveExample } from "@/components/docs/LiveExample";

/**
 * A small API that runs in the page, so the demos that send data work on a static site.
 *
 * It answers requests under /learn-api/, /api/books for the FastAPI chapter, /api/dishes for the FastAPI guide, and /api/chat and /api/customers/import for
 * the streaming chapter, whose pages have their backends' own addresses, and /api/photos for the examples page's uploads.py, by wrapping window.fetch and
 * window.XMLHttpRequest: the compiled demo makes a real request, exactly as it would to a server, and this
 * answers it. spidder sends with XMLHttpRequest only when the app reads an upload's progress, since fetch cannot
 * report it. Every request is logged, so a learner can see what spidder sent.
 */

type Todo = { id: number; text: string; done: boolean };
type Book = { id: number; title: string; author: string; copies: number };
/** As spidder/guides/lunch/main.py has it. */
type Dish = { id: number; name: string; votes: number };
type Song = { id: number; title: string; artist: string; starred: boolean };
type Entry = { id: number; method: string; path: string; body: string; status: string; pending: boolean };

/** A request's body, as the stand-in reads it. */
type Body =
  | { kind: "none" }
  | { kind: "json"; value: unknown; raw: string }
  | { kind: "text"; raw: string }
  | { kind: "form"; entries: [string, FormDataEntryValue][] }
  | { kind: "file"; type: string; size: number };

const DELAY_MS = 700;
/** How fast an upload goes: slow enough to watch, and to cancel. */
const UPLOAD_BYTES_PER_SECOND = 300_000;
const UPLOAD_MIN_MS = 1500;
const UPLOAD_MAX_MS = 6000;

function handled(path: string) {
  return path.startsWith("/learn-api/") || path === "/api/photos" || path === "/api/books" || path.startsWith("/api/books/") || path === "/api/dishes" || path.startsWith("/api/dishes/") || path in streamed;
}

/** The streaming chapter's server: answers that come in pieces, as spidder/learn/streaming/server.py sends them. */
const streamed: Record<string, (body: Body) => { type: string; pieces: string[] }> = {
  "/api/chat": (body) => {
    const sent = body.kind === "json" ? (body.value as { question?: unknown } | null) : null;
    const question = String(sent?.question ?? "").toLowerCase();
    const text = question.includes("sky")
      ? "Sunlight is a mix of colours. As it passes through the air, tiny molecules scatter the blue part of it far more than the red. So blue light reaches your eyes from every direction, and the whole sky looks blue."
      : question.includes("silk")
        ? "A spider keeps its silk as a liquid, in glands inside its body. It pulls the liquid out through small spouts called spinnerets, and the pulling turns it into a solid thread. Many spiders have several glands, each for a different kind of silk."
        : "I am a stand-in for an AI, so I only know two answers: why the sky is blue, and how spiders make silk. With a server of your own, a real model writes this text, and the page shows it in the same way.";
    return { type: "text/plain; charset=utf-8", pieces: text.split(/(?<= )/) };
  },
  "/api/customers/import": () => {
    const problems: Record<number, string> = { 37: "no email address", 142: "already a customer" };
    const rows = Array.from({ length: 200 }, (_, i) => i + 1).filter((row) => row % 10 === 0 || row in problems);
    return {
      type: "application/x-ndjson",
      pieces: rows.map((done) => JSON.stringify({ done, total: 200, problem: problems[done] ?? null }) + "\n"),
    };
  },
};

/** The time between two pieces of a streamed answer. */
const PIECE_MS = 120;

function startingSongs(): Song[] {
  return [
    { id: 1, title: "Blue in Green", artist: "Miles Davis", starred: true },
    { id: 2, title: "Hoppípolla", artist: "Sigur Rós", starred: false },
    { id: 3, title: "Teardrop", artist: "Massive Attack", starred: false },
    { id: 4, title: "Avril 14th", artist: "Aphex Twin", starred: false },
  ];
}

/** How long a request takes to fail while "Offline" is ticked: no answer comes, so it fails fast. */
const OFFLINE_MS = 150;

const store = {
  todos: [
    { id: 1, text: "Water the plants", done: false },
    { id: 2, text: "Write the release notes", done: true },
  ] as Todo[],
  nextTodo: 3,
  log: [] as Entry[],
  nextEntry: 1,
  failNext: false,
  songs: startingSongs(),
  /** The books in spidder/learn/fastapi/backend/main.py. */
  books: [
    { id: 1, title: "The Hobbit", author: "J. R. R. Tolkien", copies: 2 },
    { id: 2, title: "Kindred", author: "Octavia E. Butler", copies: 1 },
    { id: 3, title: "Dune", author: "Frank Herbert", copies: 3 },
  ] as Book[],
  /** The dishes in spidder/guides/lunch/main.py. */
  dishes: [
    { id: 1, name: "Masala dosa", votes: 4 },
    { id: 2, name: "Ramen", votes: 3 },
    { id: 3, name: "Falafel wrap", votes: 2 },
  ] as Dish[],
  /** How many answers are still to be 503 Service Unavailable, whatever the request. */
  busy: 0,
  /** Every request fails as a dropped connection does. */
  offline: false,
  /** The next change is answered 409 Conflict, which is not worth trying again. */
  refuseNext: false,
  /** The next streamed answer loses its connection half-way. */
  dropNext: false,
  listeners: new Set<() => void>(),
  snapshot: { log: [] as Entry[], failNext: false, busy: 0, offline: false, refuseNext: false, dropNext: false },
};

function emit() {
  store.snapshot = {
    log: store.log,
    failNext: store.failNext,
    busy: store.busy,
    offline: store.offline,
    refuseNext: store.refuseNext,
    dropNext: store.dropNext,
  };
  store.listeners.forEach((l) => l());
}

function size(bytes: number) {
  if (bytes < 1000) return `${bytes} B`;
  if (bytes < 1_000_000) return `${Math.round(bytes / 1000)} KB`;
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

/** What the log shows of a body: JSON or text as sent, and a file or a form as what is in it. */
function describe(body: Body): string {
  switch (body.kind) {
    case "none":
      return "";
    case "json":
    case "text":
      return body.raw;
    case "file":
      return `a file: ${body.type || "no type"}, ${size(body.size)}`;
    case "form":
      return (
        "form: " +
        body.entries
          .map(([key, value]) => (typeof value === "string" ? `${key}=${value}` : `${key}=${value.name} (${size(value.size)})`))
          .join(", ")
      );
  }
}

/** How many bytes a body is, for the pace of an upload. */
function bytes(body: Body): number {
  switch (body.kind) {
    case "none":
      return 0;
    case "json":
    case "text":
      return body.raw.length;
    case "file":
      return body.size;
    case "form":
      return body.entries.reduce((sum, [, value]) => sum + (typeof value === "string" ? value.length : value.size), 0);
  }
}

/** Read what XMLHttpRequest.send was given. */
function readSent(sent: Document | XMLHttpRequestBodyInit | null | undefined, type: string): Body {
  if (sent == null) return { kind: "none" };
  if (sent instanceof FormData) return { kind: "form", entries: [...sent.entries()] };
  if (sent instanceof Blob) return { kind: "file", type: sent.type || type, size: sent.size };
  const raw = String(sent);
  if (type.includes("application/json")) return { kind: "json", value: JSON.parse(raw), raw };
  return { kind: "text", raw };
}

/** Read a fetch Request's body. */
async function readRequest(request: Request): Promise<Body> {
  if (request.method === "GET" || request.method === "HEAD") return { kind: "none" };
  const type = request.headers.get("Content-Type") ?? "";
  if (type.includes("multipart/form-data")) return { kind: "form", entries: [...(await request.formData()).entries()] };
  if (type && !type.startsWith("text/") && !type.includes("json")) {
    const blob = await request.blob();
    return { kind: "file", type, size: blob.size };
  }
  const raw = await request.text();
  if (!raw) return { kind: "none" };
  if (type.includes("application/json")) return { kind: "json", value: JSON.parse(raw), raw };
  return { kind: "text", raw };
}

/** An answer: whole, as `text`, or a piece at a time. */
type Answer = { status: number; statusText: string; type: string; text: string; pieces?: string[] };

function json(value: unknown, status = 200, statusText = "OK"): Answer {
  return { status, statusText, type: "application/json", text: JSON.stringify(value) };
}

function plain(status: number, statusText: string): Answer {
  return { status, statusText, type: "text/plain", text: status === 204 ? "" : statusText };
}

/** The FastAPI chapter's backend, answering as spidder/learn/fastapi/backend/main.py does. */
function answerBooks(method: string, path: string, search: string, body: Body): Answer {
  const detail = (status: number, statusText: string, text: string) => json({ detail: text }, status, statusText);
  if (path === "/api/books" && method === "GET") {
    const wanted = (new URLSearchParams(search).get("search") ?? "").toLowerCase();
    return json(store.books.filter((b) => b.title.toLowerCase().includes(wanted)));
  }
  if (path === "/api/books" && method === "POST") {
    const sent = body.kind === "json" && typeof body.value === "object" && body.value ? (body.value as Partial<Book>) : {};
    const empty = (["title", "author"] as const).filter((name) => !sent[name]);
    if (empty.length > 0) {
      const wrong = empty.map((name) => ({ type: "string_too_short", loc: ["body", name], msg: "String should have at least 1 character" }));
      return json({ detail: wrong }, 422, "Unprocessable Content");
    }
    const book = { id: store.books.length + 1, title: sent.title!, author: sent.author!, copies: sent.copies ?? 1 };
    store.books = [...store.books, book];
    return json(book);
  }
  const borrowed = path.match(/^\/api\/books\/(\d+)\/borrow$/);
  if (!borrowed) return detail(404, "Not Found", "Not Found");
  if (method !== "POST") return detail(405, "Method Not Allowed", "Method Not Allowed");
  const book = store.books.find((b) => b.id === Number(borrowed[1]));
  if (!book) return detail(404, "Not Found", "No such book.");
  if (book.copies === 0) return detail(409, "Conflict", "Every copy is out.");
  const changed = { ...book, copies: book.copies - 1 };
  store.books = store.books.map((b) => (b.id === book.id ? changed : b));
  return json(changed);
}

/** What spidder/guides/lunch/main.py answers: the dishes, the most votes first, and a vote for one. */
function answerDishes(method: string, path: string): Answer {
  const voted = path.match(/^\/api\/dishes\/(\d+)\/vote$/);
  if (path !== "/api/dishes" && !voted) return plain(404, "Not Found");
  if (method !== (voted ? "POST" : "GET")) return plain(405, "Method Not Allowed");
  if (!voted) return json([...store.dishes].sort((a, b) => b.votes - a.votes));
  const dish = store.dishes.find((d) => d.id === Number(voted[1]));
  if (!dish) return json({ detail: "No such dish." }, 404, "Not Found");
  const changed = { ...dish, votes: dish.votes + 1 };
  store.dishes = store.dishes.map((d) => (d.id === dish.id ? changed : d));
  return json(changed);
}

function answer(method: string, path: string, search: string, body: Body): Answer {
  if (path in streamed) {
    if (method !== "POST") return plain(405, "Method Not Allowed");
    return { status: 200, statusText: "OK", text: "", ...streamed[path](body) };
  }
  if (path.startsWith("/api/books")) return answerBooks(method, path, search, body);
  if (path.startsWith("/api/dishes")) return answerDishes(method, path);
  // An avatar: one file, sent as its own bytes.
  if (path === "/learn-api/avatar") {
    if (method !== "PUT") return plain(405, "Method Not Allowed");
    if (body.kind !== "file") return plain(415, "Unsupported Media Type");
    return json({ type: body.type, size: body.size });
  }
  // Photos: a form holding files, as a FastAPI or Flask route would read it.
  if (path === "/learn-api/photos" || path === "/api/photos") {
    if (method !== "POST") return plain(405, "Method Not Allowed");
    if (body.kind !== "form") return plain(415, "Unsupported Media Type");
    const files = body.entries.flatMap(([, value]) => (typeof value === "string" ? [] : [value]));
    const album = body.entries.find(([key, value]) => key === "album" && typeof value === "string")?.[1] ?? "";
    return json({ album, saved: files.map((f) => ({ name: f.name, type: f.type, size: f.size })) });
  }

  // Songs, for the chapter on failures: a list, a star each, and removal.
  if (path === "/learn-api/songs") return method === "GET" ? json(store.songs) : plain(405, "Method Not Allowed");
  const star = path.match(/^\/learn-api\/songs\/(\d+)\/star$/);
  const one = path.match(/^\/learn-api\/songs\/(\d+)$/);
  if (star || one) {
    const id = Number((star ?? one)![1]);
    const song = store.songs.find((s) => s.id === id);
    if (!song) return plain(404, "Not Found");
    if (star && method === "PUT" && body.kind === "json" && typeof body.value === "boolean") {
      const changed = { ...song, starred: body.value };
      store.songs = store.songs.map((s) => (s.id === id ? changed : s));
      return json(changed);
    }
    if (one && method === "DELETE") {
      store.songs = store.songs.filter((s) => s.id !== id);
      return plain(204, "No Content");
    }
    return plain(star && method === "PUT" ? 400 : 405, star && method === "PUT" ? "Bad Request" : "Method Not Allowed");
  }

  const match = path.match(/^\/learn-api\/todos(?:\/(\d+))?$/);
  if (!match) return plain(404, "Not Found");
  const id = match[1] ? Number(match[1]) : null;
  const value = body.kind === "json" && typeof body.value === "object" && body.value ? (body.value as Record<string, unknown>) : {};

  if (id === null && method === "GET") return json(store.todos);
  if (id === null && method === "POST") {
    const todo = { id: store.nextTodo++, text: "text" in value ? String(value.text) : "", done: false };
    store.todos = [...store.todos, todo];
    return json(todo, 201, "Created");
  }
  const todo = store.todos.find((t) => t.id === id);
  if (!todo) return plain(404, "Not Found");
  if (method === "PATCH") {
    const changed = { ...todo, ...value } as Todo;
    store.todos = store.todos.map((t) => (t.id === id ? changed : t));
    return json(changed);
  }
  if (method === "DELETE") {
    store.todos = store.todos.filter((t) => t.id !== id);
    return plain(204, "No Content");
  }
  return plain(405, "Method Not Allowed");
}

/** Log a request, and give the function that records how it ended, or how it is going. */
function logRequest(method: string, path: string, body: Body) {
  const entry: Entry = { id: store.nextEntry++, method, path, body: describe(body), status: "…", pending: true };
  store.log = [...store.log.slice(-7), entry];
  emit();
  return (status: string, pending = false) => {
    store.log = store.log.map((e) => (e.id === entry.id ? { ...e, status, pending } : e));
    emit();
  };
}

/** The answer, unless the server is busy, or set to refuse or fail the next change and this is one. */
function answerOrFail(method: string, path: string, search: string, body: Body): Answer {
  if (store.busy > 0) {
    store.busy--;
    emit();
    return plain(503, "Service Unavailable");
  }
  if (store.refuseNext && method !== "GET") {
    store.refuseNext = false;
    emit();
    return plain(409, "Conflict");
  }
  if (store.failNext && method !== "GET") {
    store.failNext = false;
    emit();
    return plain(500, "Internal Server Error");
  }
  return answer(method, path, search, body);
}

/** A streamed answer's body: a piece at a time, until the last, the page stops it, or the connection is dropped. */
function inPieces(pieces: string[], signal: AbortSignal, finish: (status: string, pending?: boolean) => void): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const drop = store.dropNext;
  if (drop) {
    store.dropNext = false;
    emit();
  }
  const last = drop ? Math.ceil(pieces.length / 2) : pieces.length;
  let timer: ReturnType<typeof setTimeout>;
  let sent = 0;
  return new ReadableStream({
    start(controller) {
      const onAbort = () => {
        clearTimeout(timer);
        finish(`stopped after ${sent} of ${pieces.length} pieces`);
        controller.error(new DOMException("The request was cancelled.", "AbortError"));
      };
      const next = () => {
        if (sent < last) {
          controller.enqueue(encoder.encode(pieces[sent++]));
          finish(`200 OK, ${sent} of ${pieces.length} pieces`, true);
          timer = setTimeout(next, PIECE_MS);
          return;
        }
        signal.removeEventListener("abort", onAbort);
        if (drop) {
          finish(`connection lost after ${sent} of ${pieces.length} pieces`);
          controller.error(new TypeError("network error"));
        } else {
          finish(`200 OK, ${sent} pieces`);
          controller.close();
        }
      };
      signal.addEventListener("abort", onAbort, { once: true });
      next();
    },
  });
}

function installFetch() {
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (!handled(url.pathname)) return realFetch(input, init);

    const body = await readRequest(request);
    const finish = logRequest(request.method, url.pathname + url.search, body);

    // Wait, as a network would. Aborting counts only while waiting: the runtime also aborts a request that has
    // already been answered when its component goes away, and that answer must stay logged as it was.
    const offline = store.offline;
    await new Promise<void>((resolve, reject) => {
      const onAbort = () => {
        clearTimeout(timer);
        finish("cancelled");
        reject(new DOMException("The request was cancelled.", "AbortError"));
      };
      const timer = setTimeout(() => {
        request.signal.removeEventListener("abort", onAbort);
        resolve();
      }, offline ? OFFLINE_MS : DELAY_MS);
      request.signal.addEventListener("abort", onAbort, { once: true });
    });

    // No answer at all: the browser's fetch fails with a TypeError, as Chrome words it.
    if (offline) {
      finish("no connection");
      throw new TypeError("Failed to fetch");
    }

    const a = answerOrFail(request.method, url.pathname, url.search, body);
    if (!a.pieces) finish(`${a.status} ${a.statusText}`);
    return new Response(a.pieces ? inPieces(a.pieces, request.signal, finish) : a.status === 204 ? null : a.text, {
      status: a.status,
      statusText: a.statusText,
      headers: { "Content-Type": a.type },
    });
  };
}

/** What a stand-in XMLHttpRequest knows about its request. */
type Fake = {
  method: string;
  path: string;
  headers: Record<string, string>;
  upload: { onprogress: ((event: ProgressEvent) => void) | null };
  status: number;
  statusText: string;
  responseText: string;
  type: string;
  timer: ReturnType<typeof setTimeout> | null;
  finish: ((status: string) => void) | null;
  done: boolean;
};

function installXhr() {
  const RealXhr = window.XMLHttpRequest;

  /** An XMLHttpRequest that answers the stand-in's paths itself, reporting upload progress as it goes. */
  class StandInXhr extends RealXhr {
    fake: Fake | null = null;

    override open(method: string, url: string | URL, async = true, username?: string | null, password?: string | null) {
      const path = new URL(String(url), location.href).pathname;
      if (!handled(path)) return super.open(method, url, async, username, password);
      this.fake = {
        method: method.toUpperCase(),
        path,
        headers: {},
        upload: { onprogress: null },
        status: 0,
        statusText: "",
        responseText: "",
        type: "",
        timer: null,
        finish: null,
        done: false,
      };
    }

    override setRequestHeader(name: string, value: string) {
      if (this.fake) this.fake.headers[name.toLowerCase()] = value;
      else super.setRequestHeader(name, value);
    }

    override getResponseHeader(name: string) {
      if (!this.fake) return super.getResponseHeader(name);
      return name.toLowerCase() === "content-type" && this.fake.done ? this.fake.type : null;
    }

    override send(sent?: Document | XMLHttpRequestBodyInit | null) {
      const fake = this.fake;
      if (!fake) return super.send(sent);
      const body = readSent(sent, fake.headers["content-type"] ?? "");
      fake.finish = logRequest(fake.method, fake.path, body);
      const total = Math.max(bytes(body), 1);
      const duration = Math.min(Math.max((total / UPLOAD_BYTES_PER_SECOND) * 1000, UPLOAD_MIN_MS), UPLOAD_MAX_MS);
      const started = performance.now();
      const tick = () => {
        const loaded = Math.min(total, Math.round((total * (performance.now() - started)) / duration));
        fake.upload.onprogress?.(new ProgressEvent("progress", { lengthComputable: true, loaded, total }));
        if (loaded < total) {
          fake.timer = setTimeout(tick, 100);
          return;
        }
        // All of it has gone; the server answers a moment later.
        fake.timer = setTimeout(() => {
          const a = answerOrFail(fake.method, fake.path, "", body);
          Object.assign(fake, { status: a.status, statusText: a.statusText, responseText: a.text, type: a.type, done: true, timer: null });
          fake.finish?.(`${a.status} ${a.statusText}`);
          this.onload?.(new ProgressEvent("load"));
        }, 300);
      };
      fake.timer = setTimeout(tick, 100);
    }

    override abort() {
      const fake = this.fake;
      if (!fake) return super.abort();
      if (fake.done || fake.timer === null) return;
      clearTimeout(fake.timer);
      fake.timer = null;
      fake.finish?.("cancelled");
    }
  }

  // Read the stand-in's own values for its requests, and the real ones otherwise.
  for (const name of ["status", "statusText", "responseText", "upload"] as const) {
    const real = Object.getOwnPropertyDescriptor(RealXhr.prototype, name)!;
    Object.defineProperty(StandInXhr.prototype, name, {
      configurable: true,
      get(this: StandInXhr) {
        return this.fake ? this.fake[name] : real.get!.call(this);
      },
    });
  }
  window.XMLHttpRequest = StandInXhr;
}

let installed = false;

/** Answer the stand-in's paths in this page; pass everything else on. Installed once, never removed. */
function install() {
  if (installed) return;
  installed = true;
  installFetch();
  installXhr();
}

function subscribe(listener: () => void) {
  store.listeners.add(listener);
  return () => store.listeners.delete(listener);
}

// Installed when this module loads in the browser, before any demo on the page mounts and fetches.
if (typeof window !== "undefined") install();

const serverSnapshot = { log: [] as Entry[], failNext: false, busy: 0, offline: false, refuseNext: false, dropNext: false };

const BUSY_CHOICES = [0, 1, 2, 3, 5, 10];

/** A live demo that talks to the stand-in server, with the server's request log below it. */
export function StandInApi({
  src,
  exportName,
  title,
  light = false,
  network = false,
  stream = false,
}: {
  src: string;
  exportName: string;
  title: string;
  /** Show the demo on a light page, for one built from spidder.ui. */
  light?: boolean;
  /** Offer ways for the network to fail: a busy server, no connection, a refused change. */
  network?: boolean;
  /** The demo's answers come in pieces: offer to drop the connection part-way. */
  stream?: boolean;
}) {
  const { log, failNext, busy, offline, refuseNext, dropNext } = useSyncExternalStore(subscribe, () => store.snapshot, () => serverSnapshot);

  // The network's failures belong to this panel: they end when it leaves, so another page's demos work.
  useEffect(() => {
    if (!network) return;
    return () => {
      store.busy = 0;
      store.offline = false;
      store.refuseNext = false;
      emit();
    };
  }, [network]);

  return (
    <div>
      <LiveExample src={src} exportName={exportName} title={title} light={light} />
      <div className="keep-dark -mt-3 mb-6 overflow-hidden rounded-xl border border-white/[0.08] bg-ink-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-2.5">
          <span className="text-[12.5px] text-silk-2">
            Stand-in server{" "}
            <span className="text-silk-3">
              · runs in your browser, answers after {DELAY_MS} ms, and{" "}
              {stream
                ? `sends a piece every ${PIECE_MS} ms`
                : `takes uploads at about ${UPLOAD_BYTES_PER_SECOND / 1000} KB a second`}
            </span>
          </span>
          {stream && (
            <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-silk-2">
              <input
                type="checkbox"
                checked={dropNext}
                onChange={(e) => {
                  store.dropNext = e.target.checked;
                  emit();
                }}
                className="accent-red-600"
              />
              Lose the connection half-way
            </label>
          )}
          {!network && !stream && (
            <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-silk-2">
              <input
                type="checkbox"
                checked={failNext}
                onChange={(e) => {
                  store.failNext = e.target.checked;
                  emit();
                }}
                className="accent-red-600"
              />
              Fail the next change
            </label>
          )}
        </div>
        {network && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-white/[0.07] px-4 py-2.5 text-[12.5px] text-silk-2">
            <label className="flex items-center gap-2">
              Busy (503) for the next
              <select
                value={busy}
                onChange={(e) => {
                  store.busy = Number(e.target.value);
                  emit();
                }}
                className="rounded border border-white/15 bg-ink-900 px-1 py-0.5 text-silk"
              >
                {[...new Set([...BUSY_CHOICES, busy])].sort((a, b) => a - b).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
              answers
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={offline}
                onChange={(e) => {
                  store.offline = e.target.checked;
                  emit();
                }}
                className="accent-red-600"
              />
              Offline
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={refuseNext}
                onChange={(e) => {
                  store.refuseNext = e.target.checked;
                  emit();
                }}
                className="accent-red-600"
              />
              Refuse the next change (409)
            </label>
            <button
              type="button"
              onClick={() => {
                store.songs = startingSongs();
                emit();
              }}
              className="ml-auto text-silk-3 underline-offset-2 hover:text-silk hover:underline"
            >
              Put the songs back
            </button>
          </div>
        )}
        <ol className="max-h-56 overflow-y-auto px-4 py-2 font-mono text-[12px]" data-lenis-prevent aria-live="polite">
          {log.length === 0 && <li className="py-1 text-silk-3">No requests yet.</li>}
          {log.map((e) => (
            <li key={e.id} className="flex flex-wrap items-baseline gap-x-2 py-1">
              <span className="w-14 shrink-0 text-venom-bright">{e.method}</span>
              <span className="text-silk">{e.path}</span>
              {e.body && <span className="min-w-0 truncate text-silk-3">{e.body}</span>}
              <span
                className={clsx(
                  "ml-auto shrink-0",
                  e.pending ? "text-silk-3" : e.status.startsWith("2") ? "text-emerald-300" : "text-amber-300",
                )}
              >
                {e.status}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
