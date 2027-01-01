// The cookbook's stand-in server, for a recipe that talks to one. It runs in the recipe's own page, before the
// app, and answers the app's requests under /api/ as the recipe's server.py would, so the live preview needs no
// server. compile-demos.sh puts this file first, then the recipe's standin.js, which calls standIn() with its
// routes, and adds the result to the built page.
//
// The page around the frame can make the network slow or the server down, and is told of every request, for
// its log. Opened on its own, the recipe runs with a normal network.
(() => {
  const settings = { slow: false, down: false };
  const STATUS = {
    200: "OK",
    201: "Created",
    204: "No Content",
    400: "Bad Request",
    401: "Unauthorized",
    404: "Not Found",
    405: "Method Not Allowed",
    409: "Conflict",
    422: "Unprocessable Content",
    503: "Service Unavailable",
  };

  addEventListener("message", (event) => {
    if (event.origin === location.origin && event.data && event.data.standin) Object.assign(settings, event.data.standin);
  });
  // Ask the page around the frame for its settings, which it sends now and whenever they change.
  if (parent !== window) parent.postMessage({ standinReady: true }, location.origin);

  let next = 1;
  const tell = (entry) => {
    if (parent !== window) parent.postMessage({ standinLog: entry }, location.origin);
  };

  const realFetch = fetch.bind(window);

  /**
   * An answer sent in pieces, one every `ms`, for a route to return in place of its text. `pieces` is a list, or a
   * generator for an answer that never ends: it can give "" when it has nothing to send yet.
   */
  window.inPieces = (pieces, ms) => ({ pieces, ms });

  /** The body of an answer in pieces. Going down part-way loses the connection, as it would with a real server. */
  const stream = ({ pieces, ms }, signal, log) => {
    const bytes = new TextEncoder();
    let timer;
    return new ReadableStream({
      start(out) {
        const left = pieces[Symbol.iterator]();
        const end = (status, finish) => {
          clearTimeout(timer);
          signal.removeEventListener("abort", onAbort);
          log(status);
          finish();
        };
        const onAbort = () => end("cancelled", () => out.error(new DOMException("The request was cancelled.", "AbortError")));
        signal.addEventListener("abort", onAbort, { once: true });
        const send = () => {
          if (settings.down) return end("connection lost", () => out.error(new TypeError("The connection was lost")));
          const { done, value } = left.next();
          if (done) return end("200 OK", () => out.close());
          if (value) out.enqueue(bytes.encode(value));
          timer = setTimeout(send, settings.slow ? ms * 4 : ms);
        };
        send();
      },
      cancel() {
        clearTimeout(timer);
      },
    });
  };

  /**
   * Answer requests under /api/ with `route(method, path, body, query)`, which returns [status, json], or
   * [status, text, headers] for a file. The text can be inPieces(), for an answer that streams.
   */
  window.standIn = (route) => {
    window.fetch = async (input, init) => {
      const request = new Request(input, init);
      const url = new URL(request.url);
      if (url.origin !== location.origin || !url.pathname.startsWith("/api/")) return realFetch(input, init);

      const sent = request.method === "GET" || request.method === "HEAD" ? "" : await request.text();
      let body = null;
      try {
        body = sent ? JSON.parse(sent) : null;
      } catch {
        body = sent;
      }
      const id = next++;
      // Each message names the whole request: the preview can start before the page around it listens, and miss the first.
      const log = (status) => tell({ id, method: request.method, path: url.pathname + url.search, body: sent, status });
      log("…");

      // Cancelling counts only while the answer is on its way. The runtime also aborts a request that was answered,
      // when the next one starts, and that answer stays in the log as it was.
      await new Promise((resolve, reject) => {
        const onAbort = () => {
          clearTimeout(timer);
          log("cancelled");
          reject(new DOMException("The request was cancelled.", "AbortError"));
        };
        const timer = setTimeout(() => {
          request.signal.removeEventListener("abort", onAbort);
          resolve();
        }, settings.slow ? 2500 : 600);
        request.signal.addEventListener("abort", onAbort, { once: true });
      });

      const [status, json, headers] = settings.down
        ? [503, { detail: "The server is down" }]
        : route(request.method, url.pathname, body, url.searchParams);
      if (json && json.pieces) {
        log("200 OK, sending…");
        return new Response(stream(json, request.signal, log), { status, statusText: "OK", headers });
      }
      log(`${status} ${STATUS[status] || ""}`.trim());
      return new Response(status === 204 ? null : headers ? json : JSON.stringify(json), {
        status,
        statusText: STATUS[status] || "",
        headers: headers || { "Content-Type": "application/json" },
      });
    };
  };
})();
// The live preview's stand-in for server.py. An upload with progress goes by XMLHttpRequest, not fetch, so this
// file stands in for that too: it reads the picked file's size and first bytes as server.py does, sends the
// stand-in what it found, and reports progress while the answer is on its way. The picture you pick stays in
// this page, at an address of its own.
const me = { name: "Ada Lovelace", email: "ada@orbit.dev", picture: null };
const LIMIT = 5_000_000;
let upload = null; // what the latest upload's file was found to be, and where the page can show it

function kind(bytes) {
  const starts = (...b) => b.every((x, i) => bytes[i] === x);
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (starts(0xff, 0xd8, 0xff)) return "image/jpeg";
  const text = String.fromCharCode(...bytes);
  if (text.slice(0, 4) === "RIFF" && text.slice(8, 12) === "WEBP") return "image/webp";
  return null;
}

standIn((method, path) => {
  if (path === "/api/me") return method === "GET" ? [200, me] : [405, { detail: "Method Not Allowed" }];
  if (path !== "/api/me/picture") return [404, { detail: "Not Found" }];
  if (method === "DELETE") {
    me.picture = null;
    return [204, null];
  }
  if (method !== "POST") return [405, { detail: "Method Not Allowed" }];
  if (!upload) return [422, { detail: "Send a picture" }];
  if (upload.size > LIMIT) return [413, { detail: "Pictures can be up to 5 MB" }];
  if (!upload.kind) return [415, { detail: "That file isn't a PNG, JPG or WebP picture" }];
  me.picture = upload.url;
  return [200, { picture: me.picture }];
});

(() => {
  const STATUS = { 413: "Content Too Large", 415: "Unsupported Media Type" };
  let slow = false;
  addEventListener("message", (event) => {
    if (event.origin === location.origin && event.data && event.data.standin) slow = Boolean(event.data.standin.slow);
  });
  const Real = window.XMLHttpRequest;

  class StandInRequest {
    constructor() {
      this.upload = {};
      this.status = 0;
      this.statusText = "";
      this.responseText = "";
      this.type = null;
      this.headers = {};
    }
    open(method, url) {
      this.method = method;
      this.url = new URL(url, location.href);
    }
    setRequestHeader(name, value) {
      this.headers[name] = value;
    }
    getResponseHeader(name) {
      return name.toLowerCase() === "content-type" ? this.type : null;
    }
    abort() {
      this.aborted = true;
      clearInterval(this.ticking);
    }
    async send(body) {
      if (this.url.origin !== location.origin || !this.url.pathname.startsWith("/api/")) return this.passOn(body);
      const file = body instanceof FormData ? [...body.values()].find((v) => v instanceof File) : null;
      upload = file
        ? { size: file.size, kind: kind(new Uint8Array(await file.slice(0, 12).arrayBuffer())), url: URL.createObjectURL(file) }
        : null;
      // Progress as a real upload of this size might go, held short of the end until the answer comes.
      const total = file ? file.size : 1;
      let sent = 0;
      const step = total / (slow ? 40 : 10);
      this.ticking = setInterval(() => {
        sent = Math.min(sent + step, total * 0.95);
        this.upload.onprogress?.({ lengthComputable: true, loaded: sent, total });
      }, 60);
      const described = file ? { picture: { name: file.name, size: file.size, type: file.type } } : null;
      let response;
      try {
        response = await window.fetch(this.url.href, {
          method: this.method,
          headers: { "Content-Type": "application/json" },
          body: described ? JSON.stringify(described) : undefined,
        });
      } catch {
        clearInterval(this.ticking);
        if (!this.aborted) this.onerror?.();
        return;
      }
      clearInterval(this.ticking);
      if (this.aborted) return;
      this.upload.onprogress?.({ lengthComputable: true, loaded: total, total });
      this.status = response.status;
      this.statusText = response.statusText || STATUS[response.status] || "";
      this.type = response.headers.get("content-type");
      this.responseText = await response.text();
      this.onload?.();
    }
    passOn(body) {
      const real = new Real();
      real.open(this.method, this.url.href);
      for (const [name, value] of Object.entries(this.headers)) real.setRequestHeader(name, value);
      real.upload.onprogress = (event) => this.upload.onprogress?.(event);
      real.onload = () => {
        Object.assign(this, { status: real.status, statusText: real.statusText, responseText: real.responseText });
        this.type = real.getResponseHeader("content-type");
        this.onload?.();
      };
      real.onerror = () => this.onerror?.();
      this.abort = () => real.abort();
      real.send(body);
    }
  }
  window.XMLHttpRequest = StandInRequest;
})();
