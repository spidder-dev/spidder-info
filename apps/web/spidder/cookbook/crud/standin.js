// The live preview's stand-in for server.py: the same contacts, and the same answers.
const contacts = [
  { id: 1, name: "Ada Lovelace", email: "ada@example.com" },
  { id: 2, name: "Grace Hopper", email: "grace@example.com" },
  { id: 3, name: "Alan Turing", email: "alan@example.com" },
];
let nextId = 4;

function check(body, otherThan = 0) {
  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim();
  if (!name || !email.includes("@")) return [422, { detail: "Enter a name and an email" }];
  if (contacts.some((c) => c.email.toLowerCase() === email.toLowerCase() && c.id !== otherThan))
    return [409, { detail: "That email is already on the list" }];
  return [200, { name, email }];
}

standIn((method, path, body) => {
  if (path === "/api/contacts") {
    if (method === "GET") return [200, contacts];
    if (method !== "POST") return [405, { detail: "Method Not Allowed" }];
    const [status, tidy] = check(body);
    if (status !== 200) return [status, tidy];
    const added = { id: nextId++, ...tidy };
    contacts.push(added);
    return [201, added];
  }
  const match = path.match(/^\/api\/contacts\/(\d+)$/);
  if (!match) return [404, { detail: "Not Found" }];
  const id = Number(match[1]);
  const found = contacts.find((c) => c.id === id);
  if (!found) return [404, { detail: "No such contact" }];
  if (method === "PUT") {
    const [status, tidy] = check(body, id);
    if (status !== 200) return [status, tidy];
    Object.assign(found, tidy);
    return [200, found];
  }
  if (method === "DELETE") {
    contacts.splice(contacts.indexOf(found), 1);
    return [204, null];
  }
  return [405, { detail: "Method Not Allowed" }];
});
