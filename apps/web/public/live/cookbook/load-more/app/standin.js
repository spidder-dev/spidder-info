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
// The live preview's stand-in for server.py: the same 34 events, ten to a page.
const SIZE = 10;
const EVENTS = [
  { id: 34, who: "Ada Lovelace", did: "merged", what: "pull request #240", when: "Just now" },
  { id: 33, who: "Edsger Dijkstra", did: "deployed", what: "v2.48 to production", when: "4 min ago" },
  { id: 32, who: "Margaret Hamilton", did: "renamed", what: "the Beacon project", when: "18 min ago" },
  { id: 31, who: "Katherine Johnson", did: "pinned", what: "the on-call guide", when: "42 min ago" },
  { id: 30, who: "Alan Turing", did: "commented on", what: "issue #228", when: "1 hour ago" },
  { id: 29, who: "Grace Hopper", did: "reviewed", what: "pull request #225", when: "2 hours ago" },
  { id: 28, who: "Ada Lovelace", did: "archived", what: "the Q3 roadmap", when: "3 hours ago" },
  { id: 27, who: "Edsger Dijkstra", did: "opened", what: "issue #219", when: "5 hours ago" },
  { id: 26, who: "Margaret Hamilton", did: "closed", what: "issue #216", when: "6 hours ago" },
  { id: 25, who: "Katherine Johnson", did: "invited", what: "Barbara Liskov to the workspace", when: "8 hours ago" },
  { id: 24, who: "Alan Turing", did: "merged", what: "pull request #210", when: "Yesterday, 18:20" },
  { id: 23, who: "Grace Hopper", did: "deployed", what: "v2.46 to production", when: "Yesterday, 16:05" },
  { id: 22, who: "Ada Lovelace", did: "renamed", what: "the Compass project", when: "Yesterday, 14:47" },
  { id: 21, who: "Edsger Dijkstra", did: "pinned", what: "the release checklist", when: "Yesterday, 11:30" },
  { id: 20, who: "Margaret Hamilton", did: "commented on", what: "issue #198", when: "Yesterday, 09:12" },
  { id: 19, who: "Katherine Johnson", did: "reviewed", what: "pull request #195", when: "Dec 19, 12:15" },
  { id: 18, who: "Alan Turing", did: "archived", what: "the 2025 hiring plan", when: "Dec 19, 17:32" },
  { id: 17, who: "Grace Hopper", did: "opened", what: "issue #189", when: "Dec 19, 13:49" },
  { id: 16, who: "Ada Lovelace", did: "closed", what: "issue #186", when: "Dec 18, 09:06" },
  { id: 15, who: "Edsger Dijkstra", did: "invited", what: "Frances Allen to the workspace", when: "Dec 18, 14:23" },
  { id: 14, who: "Margaret Hamilton", did: "merged", what: "pull request #180", when: "Dec 18, 10:40" },
  { id: 13, who: "Katherine Johnson", did: "deployed", what: "v2.43 to production", when: "Dec 17, 15:57" },
  { id: 12, who: "Alan Turing", did: "renamed", what: "the Delta project", when: "Dec 17, 11:14" },
  { id: 11, who: "Grace Hopper", did: "pinned", what: "the design principles", when: "Dec 17, 16:31" },
  { id: 10, who: "Ada Lovelace", did: "commented on", what: "issue #168", when: "Dec 16, 12:48" },
  { id: 9, who: "Edsger Dijkstra", did: "reviewed", what: "pull request #165", when: "Dec 16, 17:05" },
  { id: 8, who: "Margaret Hamilton", did: "archived", what: "the old pricing page", when: "Dec 16, 13:22" },
  { id: 7, who: "Katherine Johnson", did: "opened", what: "issue #159", when: "Dec 15, 09:39" },
  { id: 6, who: "Alan Turing", did: "closed", what: "issue #156", when: "Dec 15, 14:56" },
  { id: 5, who: "Grace Hopper", did: "invited", what: "Radia Perlman to the workspace", when: "Dec 15, 10:13" },
  { id: 4, who: "Ada Lovelace", did: "merged", what: "pull request #150", when: "Dec 12, 15:30" },
  { id: 3, who: "Edsger Dijkstra", did: "deployed", what: "v2.41 to production", when: "Dec 12, 11:47" },
  { id: 2, who: "Margaret Hamilton", did: "renamed", what: "the Ember project", when: "Dec 12, 16:04" },
  { id: 1, who: "Katherine Johnson", did: "pinned", what: "the January goals", when: "Dec 11, 12:21" },
];

standIn((method, path, body, query) => {
  if (path !== "/api/activity") return [404, { detail: "Not Found" }];
  if (method !== "GET") return [405, { detail: "Method Not Allowed" }];
  const pages = Math.max(1, Math.ceil(EVENTS.length / SIZE));
  const page = Math.min(Math.max(Number(query.get("page")) || 1, 1), pages);
  return [200, { items: EVENTS.slice((page - 1) * SIZE, page * SIZE), page, pages, size: SIZE, total: EVENTS.length }];
});
