// The live preview's stand-in for server.py: one account, and 429 after five wrong passwords in a minute.
const account = { name: "Ada Lovelace", email: "ada@example.com", tasks_due: 3, unread: 12 };
let wrongTries = [];

standIn((method, path, body) => {
  if (method !== "POST") return [405, { detail: "Method Not Allowed" }];
  if (path === "/api/logout") return [204, null];
  if (path !== "/api/login") return [404, { detail: "Not Found" }];
  const now = Date.now();
  wrongTries = wrongTries.filter((t) => now - t < 60_000);
  if (wrongTries.length >= 5) return [429, { detail: "Too many tries" }];
  const email = String(body?.email ?? "").trim().toLowerCase();
  if (email !== account.email || body?.password !== "analytical") {
    wrongTries.push(now);
    return [401, { detail: "Wrong email or password" }];
  }
  return [200, account];
});
