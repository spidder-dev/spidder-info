// The live preview's stand-in for server.py: the same orders, and a new one arriving at each refresh.
const orders = [
  { id: 1042, customer: "Ada Lovelace", total: 12900, status: "Paid", placed: "Today, 09:41" },
  { id: 1041, customer: "Grace Hopper", total: 4850, status: "Pending", placed: "Today, 08:15" },
  { id: 1040, customer: "Alan Turing", total: 23000, status: "Paid", placed: "Yesterday" },
  { id: 1039, customer: "Katherine Johnson", total: 1999, status: "Refunded", placed: "Yesterday" },
  { id: 1038, customer: "Linus Torvalds", total: 7425, status: "Paid", placed: "Mon" },
];
const incoming = [
  { id: 1043, customer: "Margaret Hamilton", total: 5600, status: "Pending", placed: "Just now" },
  { id: 1044, customer: "Tim Berners-Lee", total: 15000, status: "Paid", placed: "Just now" },
  { id: 1045, customer: "Barbara Liskov", total: 3275, status: "Pending", placed: "Just now" },
];
let loads = 0;

standIn((method, path) => {
  if (path !== "/api/orders") return [404, { detail: "Not Found" }];
  if (method !== "GET") return [405, { detail: "Method Not Allowed" }];
  if (loads++ > 0 && incoming.length) orders.unshift(incoming.shift());
  return [200, orders];
});
