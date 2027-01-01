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
