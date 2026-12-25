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
