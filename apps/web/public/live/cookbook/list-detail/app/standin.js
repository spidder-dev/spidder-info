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
// The live preview's stand-in for server.py: the same products, and the same answers.
const PRODUCTS = [
  {
    id: 41, name: "Dot-grid notebook", kind: "A5, 192 pages", price: 2400, mark: "A5", stock: 34,
    description: "Lay-flat binding and 100 gsm paper that takes fountain pen ink without showing through. The dots are faint enough to disappear when you write.",
    details: [["Size", "148 × 210 mm"], ["Paper", "100 gsm, ivory"], ["Pages", "192, numbered"], ["Binding", "Sewn, lay-flat"]],
  },
  {
    id: 42, name: "Brass rollerball", kind: "Pen, 0.5 mm", price: 4800, mark: "Br", stock: 12,
    description: "Turned from solid brass, it gets a warm patina where your fingers rest. Takes standard rollerball refills, so it will outlast all of them.",
    details: [["Length", "134 mm"], ["Weight", "38 g"], ["Ink", "Black gel, 0.5 mm"], ["Refill", "Any standard rollerball"]],
  },
  {
    id: 43, name: "Felt desk mat", kind: "Merino wool, 80 × 30 cm", price: 5600, mark: "Fe", stock: 0,
    description: "Five millimetres of pressed merino: soft under your wrists, quiet under a keyboard, and heavy enough to stay put.",
    details: [["Size", "800 × 300 mm"], ["Thickness", "5 mm"], ["Material", "100% merino wool felt"], ["Care", "Spot clean"]],
  },
  {
    id: 44, name: "Pencil set", kind: "Six grades, 2H to 6B", price: 1800, mark: "6B", stock: 58,
    description: "Cedar pencils in six grades, from a crisp 2H for plans to a soft 6B for shading. Sharpened, and in a tin that keeps them that way.",
    details: [["Grades", "2H, H, HB, 2B, 4B, 6B"], ["Wood", "Incense cedar"], ["Tin", "Recycled steel"], ["Count", "6"]],
  },
  {
    id: 45, name: "Ceramic mug", kind: "Stoneware, 350 ml", price: 3200, mark: "Mu", stock: 9,
    description: "Thrown by hand and glazed inside only, so the outside keeps the feel of the clay. Dishwasher safe, though it deserves better.",
    details: [["Holds", "350 ml"], ["Glaze", "Inside only"], ["Made in", "Stoke-on-Trent"], ["Dishwasher", "Safe"]],
  },
  {
    id: 46, name: "Linen tote", kind: "Natural linen, 15 L", price: 2900, mark: "To", stock: 21,
    description: "Big enough for a laptop and a notebook, light enough to fold into a pocket. The linen softens with every wash.",
    details: [["Holds", "15 litres"], ["Size", "380 × 420 mm"], ["Handles", "650 mm"], ["Material", "Washed linen"]],
  },
];
const CARD = ["id", "name", "kind", "price", "mark"];

standIn((method, path) => {
  if (method !== "GET") return [405, { detail: "Method Not Allowed" }];
  if (path === "/api/products") return [200, PRODUCTS.map((p) => Object.fromEntries(CARD.map((key) => [key, p[key]])))];
  const match = path.match(/^\/api\/products\/([^/]+)$/);
  if (!match) return [404, { detail: "Not Found" }];
  const i = PRODUCTS.findIndex((p) => String(p.id) === match[1]);
  if (i === -1) return [404, { detail: "No such product" }];
  const after = PRODUCTS[(i + 1) % PRODUCTS.length];
  return [200, { ...PRODUCTS[i], next: { id: after.id, name: after.name } }];
});
