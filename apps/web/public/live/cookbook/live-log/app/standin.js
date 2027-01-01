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
// The live preview's stand-in for server.py: the same made-up log, a line every half second or so, in an answer
// that never ends. Lines go on being written while the connection is down, so the page has some to catch up on.
const ORDERS = ["INFO", "api", "GET /orders 200 in {ms} ms", { path: "/orders", status: 200 }];
const HEALTH = ["INFO", "api", "GET /health 200 in 2 ms", { path: "/health", status: 200 }];
const RECEIPT = ["INFO", "worker", "Sent the receipt for order {order}", { order: "{order}", queue: "email" }];
const CREATED = ["INFO", "api", "POST /orders 201 in {ms} ms", { path: "/orders", status: 201 }];
const CLEARED = ["INFO", "worker", "Cleared 14 old sessions", { took: "{ms} ms" }];
const SLOW = ["WARN", "api", "Slow query: 1.8 s on orders", { table: "orders", rows: 48210 }];
const DECLINED = ["ERROR", "pay", "Card declined for order {order}", { order: "{order}", amount: "$64.00", reason: "insufficient funds" }];
const USUAL = [ORDERS, CREATED, RECEIPT, HEALTH, ORDERS, ORDERS, CLEARED, HEALTH];

const sample = (n) => (n % 29 === 11 || n % 47 === 5 ? DECLINED : n % 17 === 9 ? SLOW : USUAL[(n * 3 + (n >> 3)) % USUAL.length]);
/** How long until line n, in milliseconds: busy for a while, then quiet. */
const gap = (n) => Math.round(520 + 380 * Math.sin(n / 7) + ((n * 53) % 97));

const lines = [];

function write(at) {
  const n = lines.length;
  const [level, service, message, details] = sample(n);
  const fill = (text) =>
    typeof text === "string" ? text.replace("{ms}", 12 + ((n * 37) % 120)).replace("{order}", 1000 + n) : text;
  const date = new Date(at);
  const pad = (number, width) => String(number).padStart(width, "0");
  lines.push({
    id: n + 1,
    at: at / 1000,
    time: `${[date.getHours(), date.getMinutes(), date.getSeconds()].map((x) => pad(x, 2)).join(":")}.${pad(date.getMilliseconds(), 3)}`,
    level,
    service,
    message: fill(message),
    details: Object.fromEntries(Object.entries(details).map(([name, value]) => [name, fill(value)])),
  });
}

let past = 0;
for (let n = 0; n < 130; n++) past += gap(n);
for (let n = 0; n < 130; n++) write(Date.now() - (past -= gap(n)));
const keepWriting = () =>
  setTimeout(() => {
    write(Date.now());
    keepWriting();
  }, gap(lines.length));
keepWriting();

function* follow(after) {
  while (true) {
    const news = lines.slice(after);
    after = lines.length;
    yield news.map((line) => JSON.stringify(line) + "\n").join("");
  }
}

standIn((method, path, body, query) => {
  if (path !== "/api/logs") return [404, { detail: "Not Found" }];
  if (method !== "GET") return [405, { detail: "Method Not Allowed" }];
  return [200, inPieces(follow(Number(query.get("after") || 0)), 200), { "Content-Type": "application/x-ndjson" }];
});
