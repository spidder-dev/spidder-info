// A pretend server for the previews of DataTable and DataChart, which have none:
// it answers /api/pretend-sales in the page, as spidder.server's table_route would.
const FIRST = ["Ada", "Grace", "Linus", "Margaret", "Alan", "Katherine", "Barbara", "Zoë"];
const LAST = ["Lovelace", "Hopper", "Torvalds", "Hamilton", "Turing", "Johnson", "Liskov"];
const CITIES = ["Pune", "Jaipur", "Mumbai", "Mysuru", "Kochi"];
const COLUMNS = [
  { key: "order", label: "Order", type: "number" },
  { key: "placed", label: "Placed", type: "date" },
  { key: "customer", label: "Customer", type: "text" },
  { key: "city", label: "City", type: "text" },
  { key: "email", label: "Email", type: "text" },
  { key: "status", label: "Status", type: "text" },
  { key: "total", label: "Total", type: "number" },
];
let ROWS = Array.from({ length: 1240 }, (_, i) => ({
  order: 1001 + i,
  placed: new Date(Date.UTC(2026, 0, 1 + ((i * 37) % 350))).toISOString().slice(0, 10),
  customer: `${FIRST[(i * 5) % 8]} ${LAST[(i * 3) % 7]}`,
  city: CITIES[(i * 3) % 5],
  email: `${FIRST[(i * 5) % 8].toLowerCase().replace("ë", "e")}@${LAST[(i * 3) % 7].toLowerCase()}.example`,
  status: i % 11 === 6 ? null : ["Paid", "Paid", "Open", "Paid", "Refunded"][(i * 7) % 5],
  total: Math.round(((i * 7919) % 48000) + 950) / 100,
}));

/** The columns that show, which a search and a file go by. */
function showing(hide) {
  const hidden = (hide ?? "").split(",");
  return COLUMNS.filter((column) => !hidden.includes(column.key));
}

/** The rows that a search and some filters leave. */
function matching(sought, columns, filters) {
  const search = (sought ?? "").trim().toLowerCase();
  const texts = columns.filter((column) => column.type === "text");
  let rows = search
    ? ROWS.filter((row) => texts.some((column) => (row[column.key] ?? "").toLowerCase().includes(search)))
    : ROWS;
  // ISO dates compare as text, as numbers do as numbers.
  for (const [key, asked] of Object.entries(filters)) {
    rows = rows.filter(({ [key]: value }) =>
      Array.isArray(asked)
        ? asked.includes(value)
        : value !== null && value >= (asked.min ?? value) && value <= (asked.max ?? value),
    );
  }
  return rows;
}

/** The sums of a DataChart's bars, for what the table's link says. */
function bars(params) {
  const [x, y] = [params.get("x"), params.get("y")];
  const view = new URLSearchParams(params.get("view") ?? "");
  const filters = {};
  for (const { key, type } of COLUMNS) {
    const said = view.get(key);
    if (!said || key === x) continue;
    const read = (word) => (word === "none" ? null : type === "number" ? Number(word) : word);
    const [min, max] = said.split("..").map((end) => (end ? read(end) : undefined));
    filters[key] = said.includes("..") ? { min, max } : said.split(",").map(read);
  }
  const [column, ...rest] = [x, y].map((name) => COLUMNS.find(({ key }) => key === name)).filter(Boolean);
  const dates = column.type === "date";
  const bar = (row) => (dates ? row[x].slice(0, 7) : row[x]);
  const sums = (rows) => {
    const found = new Map();
    // In cents, so it adds up as it would by hand.
    for (const row of rows) found.set(bar(row), (found.get(bar(row)) ?? 0) + (y ? Math.round(row[y] * 100) : 100));
    return found;
  };
  // Every bar keeps its place, whatever matches: the largest first, or by date.
  const all = [...sums(ROWS)].sort(([a, most], [b, least]) => (dates ? (a < b ? -1 : 1) : least - most));
  const now = sums(matching(view.get("search"), showing(view.get("hide")), filters));
  const rows = all.map(([name]) => {
    const amount = (now.get(name) ?? 0) / 100;
    if (!dates) return { x: name, y: amount };
    const last = new Date(Date.UTC(Number(name.slice(0, 4)), Number(name.slice(5)), 0)).getUTCDate();
    return { x: `${name}-01`, to: `${name}-${last}`, y: amount };
  });
  return { rows, total: rows.length, ...(dates ? { by: "month" } : {}), columns: [column, ...rest] };
}

function answer(params) {
  if (params.get("format") === "chart") return bars(params);
  const sort = params.get("sort");
  const columns = showing(params.get("hide"));
  let rows = matching(params.get("search"), columns, JSON.parse(params.get("filters") ?? "{}"));
  if (sort) {
    const there = rows.filter((row) => row[sort] !== null);
    const order = params.get("dir") === "desc" ? -1 : 1;
    there.sort((a, b) => (a[sort] < b[sort] ? -order : a[sort] > b[sort] ? order : 0));
    rows = there.concat(rows.filter((row) => row[sort] === null));
  }
  if (params.get("format") === "csv") {
    const lines = rows.map((row) => columns.map((column) => row[column.key] ?? "").join(","));
    return "\ufeff" + [columns.map((column) => column.label).join(","), ...lines].join("\n") + "\n";
  }
  if (params.get("format") === "keys") return { keys: rows.map((row) => row[params.get("pick")]).slice(0, 10000) };
  const size = Number(params.get("size"));
  const page = Math.min(Number(params.get("page")), Math.max(1, Math.ceil(rows.length / size)));
  return {
    rows: rows.slice((page - 1) * size, page * size),
    total: rows.length,
    page,
    size,
    columns: COLUMNS,
    // In cents, so it adds up as it would by hand.
    totals: { total: rows.reduce((sum, row) => sum + Math.round(row.total * 100), 0) / 100 },
    download: 100000,
    pick_all: 10000,
  };
}

/** What the app's own routes would do with the picked rows. */
function act(name, picked) {
  if (name === "delete") ROWS = ROWS.filter((row) => !picked.includes(row.order));
  else ROWS = ROWS.map((row) => (picked.includes(row.order) ? { ...row, status: "Paid" } : row));
  return null;
}

let started = false;

/** Starts the pretend server, and gives its address. */
export function pretendSales() {
  if (!started) {
    started = true;
    const real = window.fetch;
    window.fetch = async (url, options) => {
      const asked = new URL(url, location.href);
      const here = asked.pathname.match(/^\/api\/pretend-sales(?:\/(paid|delete))?$/);
      if (!here) return real(url, options);
      await new Promise((done) => setTimeout(done, 200));
      if (options?.signal?.aborted) throw new DOMException("Aborted", "AbortError");
      const given = here[1] ? act(here[1], JSON.parse(options.body)) : answer(asked.searchParams);
      if (typeof given !== "string") return Response.json(given);
      return new Response(given, { headers: { "content-type": "text/csv", "content-disposition": 'attachment; filename="orders.csv"' } });
    };
  }
  return "/api/pretend-sales";
}
