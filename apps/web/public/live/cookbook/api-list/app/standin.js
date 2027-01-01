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
// The live preview's stand-in for server.py: the same orders, and a new one arriving at each refresh.
const orders = [
  { id: 1042, customer: "Ada Lovelace", total: 12900, status: "Paid", placed: "Today, 09:41" },
  { id: 1041, customer: "Grace Hopper", total: 4850, status: "Pending", placed: "Today, 08:15" },
  { id: 1040, customer: "Alan Turing", total: 23000, status: "Paid", placed: "Yesterday" },
  { id: 1039, customer: "Katherine Johnson", total: 1999, status: "Refunded", placed: "Yesterday" },
  { id: 1038, customer: "Linus Torvalds", total: 7425, status: "Paid", placed: "Mon" },
];
const incoming = [
  { id: 1043, customer: "Margaret Hamilton", total: 5600, status: "Pending", placed: "Just now" },
  { id: 1044, customer: "Tim Berners-Lee", total: 15000, status: "Paid", placed: "Just now" },
  { id: 1045, customer: "Barbara Liskov", total: 3275, status: "Pending", placed: "Just now" },
];
let loads = 0;

standIn((method, path) => {
  if (path !== "/api/orders") return [404, { detail: "Not Found" }];
  if (method !== "GET") return [405, { detail: "Method Not Allowed" }];
  if (loads++ > 0 && incoming.length) orders.unshift(incoming.shift());
  return [200, orders];
});
