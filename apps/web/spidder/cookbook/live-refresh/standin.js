// The live preview's stand-in for server.py: the same services, with response times that move a little at each
// load, and the email service slowing down for a few loads, then recovering.
const services = [
  { name: "API", latency: 82 },
  { name: "Web app", latency: 140 },
  { name: "Database", latency: 12 },
  { name: "Background jobs", latency: 230 },
  { name: "Email delivery", latency: 410 },
  { name: "Search", latency: 95 },
];
let loads = 0;

standIn((method, path) => {
  if (path !== "/api/status") return [404, { detail: "Not Found" }];
  if (method !== "GET") return [405, { detail: "Method Not Allowed" }];
  const load = loads++;
  return [
    200,
    {
      services: services.map((service, i) => {
        const slow = service.name === "Email delivery" && load % 6 >= 2 && load % 6 <= 3;
        return {
          name: service.name,
          latency: slow ? 2400 + 37 * load : service.latency + ((load * 7 + i * 13) % 23),
          status: slow ? "Degraded" : "Operational",
        };
      }),
    },
  ];
});
