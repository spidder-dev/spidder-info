// The live preview's stand-in for server.py: the same products, and the same answers.
const PRODUCTS = [
  { id: 1, name: "Dot-grid notebook", shelf: "A1", in_stock: 34, reorder_at: 10, supplier: "Northfold Paper" },
  { id: 2, name: "Brass rollerball", shelf: "A3", in_stock: 6, reorder_at: 8, supplier: "Halden Works" },
  { id: 3, name: "Felt desk mat", shelf: "B2", in_stock: 0, reorder_at: 4, supplier: "Halden Works" },
  { id: 4, name: "Pencil set", shelf: "B4", in_stock: 58, reorder_at: 20, supplier: "Northfold Paper" },
  { id: 5, name: "Ceramic mug", shelf: "C1", in_stock: 3, reorder_at: 6, supplier: null },
  { id: 6, name: "Linen tote", shelf: "C2", in_stock: 21, reorder_at: 10, supplier: "Northfold Paper" },
];

standIn((method, path, body, query) => {
  if (path === "/api/products") {
    if (method !== "GET") return [405, { detail: "Method Not Allowed" }];
    const search = (query.get("search") || "").trim().toLowerCase();
    const low = (query.get("low") || "").toLowerCase() === "true";
    return [200, PRODUCTS.filter((p) => p.name.toLowerCase().includes(search) && (!low || p.in_stock <= p.reorder_at))];
  }
  const match = path.match(/^\/api\/products\/(\d+)\/stock$/);
  if (!match) return [404, { detail: "Not Found" }];
  if (method !== "POST") return [405, { detail: "Method Not Allowed" }];
  const product = PRODUCTS.find((p) => String(p.id) === match[1]);
  if (!product) return [404, { detail: "No such product." }];
  if (!Number.isInteger(body && body.by)) {
    return [422, { detail: [{ type: "missing", loc: ["body", "by"], msg: "Field required", input: body }] }];
  }
  if (product.in_stock + body.by < 0) return [409, { detail: `Only ${product.in_stock} left on the shelf.` }];
  product.in_stock += body.by;
  return [200, { ...product }];
});
