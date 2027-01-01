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
// The live preview's stand-in for server.py: the same 1,240 orders, and the answers table_route gives for them.
const FIRST = ["Ada", "Grace", "Linus", "Margaret", "Alan", "Katherine", "Barbara", "Zoë"];
const LAST = ["Lovelace", "Hopper", "Torvalds", "Hamilton", "Turing", "Johnson", "Liskov"];
const STATUSES = ["Paid", "Paid", "Open", "Paid", "Refunded"];
const COLUMNS = [
  { key: "order", label: "Order", type: "number" },
  { key: "placed", label: "Placed", type: "date" },
  { key: "customer", label: "Customer", type: "text" },
  { key: "status", label: "Status", type: "text" },
  { key: "total", label: "Total", type: "number" },
];
const orders = Array.from({ length: 1240 }, (_, i) => ({
  order: 1001 + i,
  placed: new Date(Date.UTC(2026, 0, 1 + ((i * 37) % 350))).toISOString().slice(0, 10),
  customer: `${FIRST[(i * 5) % 8]} ${LAST[(i * 3) % 7]}`,
  status: i % 11 === 6 ? null : STATUSES[(i * 7) % 5],
  total: (((i * 7919) % 48000) + 950) / 100,
}));

standIn((method, path, body, query) => {
  if (path !== "/api/orders") return [404, { detail: "Not Found" }];
  if (method !== "GET") return [405, { detail: "Method Not Allowed" }];
  const search = (query.get("search") || "").trim().toLowerCase();
  const sort = query.get("sort");
  if (sort && !COLUMNS.some((column) => column.key === sort)) return [422, { detail: `There is no column called "${sort}".` }];
  const has = (text) => text !== null && text.toLowerCase().includes(search);
  let rows = search ? orders.filter((order) => has(order.customer) || has(order.status)) : orders;
  if (sort) {
    const way = query.get("dir") === "desc" ? -1 : 1;
    // Rows with nothing in the column go last, whichever way it is sorted.
    const there = rows.filter((order) => order[sort] !== null);
    there.sort((a, b) => (a[sort] < b[sort] ? -way : a[sort] > b[sort] ? way : 0));
    rows = [...there, ...rows.filter((order) => order[sort] === null)];
  }
  if (query.get("format") === "csv") {
    const cell = (value) => (value === null ? "" : Number.isInteger(value) ? String(value) : value);
    const lines = rows.map((order) => COLUMNS.map(({ key }) => (key === "total" ? decimal(order[key]) : cell(order[key]))).join(","));
    const file = "\ufeff" + [COLUMNS.map((column) => column.label).join(","), ...lines].join("\r\n") + "\r\n";
    return [200, file, { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="orders.csv"' }];
  }
  const size = Math.min(Number(query.get("size")) || 50, 500);
  const page = Math.min(Number(query.get("page")) || 1, Math.max(1, Math.ceil(rows.length / size)));
  return [200, { rows: rows.slice((page - 1) * size, page * size), total: rows.length, page, size, columns: COLUMNS, download: 100000 }];
});

/** A total as Python writes a float: 12 is 12.0. */
function decimal(value) {
  return Number.isInteger(value) ? `${value}.0` : String(value);
}
