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
