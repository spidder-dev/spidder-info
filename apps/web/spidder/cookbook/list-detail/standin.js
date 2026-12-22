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
