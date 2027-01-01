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
// The live preview's stand-in for server.py: the same 46 invoices, sorted, filtered and cut into pages the same way.
const PAGE_SIZE = 8;
const CUSTOMERS = [
  "Alder & Finch", "Brightwater Co", "Cobalt Labs", "Dunmore Studio", "Evergreen Health", "Foxglove Media",
  "Granite Works", "Halcyon Travel", "Ironbark Supply", "Juniper Dental", "Kestrel Analytics", "Lumen Print", "Marlow Bikes",
];
const invoices = Array.from({ length: 46 }, (_, i) => ({
  number: `INV-${1046 - i}`,
  customer: CUSTOMERS[(i * 5) % CUSTOMERS.length],
  status: i % 9 === 4 ? "Overdue" : i < 3 || (i < 20 && i % 5 === 2) ? "Open" : "Paid",
  issued: new Date(Date.UTC(2026, 11, 18) - (i * 2 + (i % 3)) * 86400000).toISOString().slice(0, 10),
  amount: ((i * 104729 + 35113) % 480000) + 12000,
}));

standIn((method, path, body, query) => {
  if (path !== "/api/invoices") return [404, { detail: "Not Found" }];
  if (method !== "GET") return [405, { detail: "Method Not Allowed" }];
  const status = query.get("status") || "all";
  const sort = query.get("sort") || "-issued";
  const key = sort.replace(/^-/, "");
  if (!["customer", "issued", "amount"].includes(key)) return [422, { detail: `Can't sort by ${key}` }];
  const down = sort.startsWith("-");
  const rows = invoices
    .filter((i) => status === "all" || i.status.toLowerCase() === status)
    .sort((a, b) => (a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0) * (down ? -1 : 1));
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const page = Math.min(Math.max(Number(query.get("page")) || 1, 1), pages);
  return [200, { rows: rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), page, pages, total: rows.length }];
});
