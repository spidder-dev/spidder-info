// The live preview's stand-in for server.py: the same posts, and the same answers. Alan's post was deleted
// after the feed loaded, so liking it answers 404, as server.py does.
const posts = [
  { id: 1, author: "Ada Lovelace", role: "Engineering", posted: "2h", text: "Search now covers every workspace. Type a project, a person or a file, and it's there in under 100 ms.", likes: 24, liked: false, replies: 6 },
  { id: 2, author: "Grace Hopper", role: "Platform", posted: "5h", text: "Deploys are down from four minutes to forty seconds. Thanks to everyone who tested the new pipeline.", likes: 1180, liked: true, replies: 31 },
  { id: 3, author: "Katherine Johnson", role: "Data", posted: "Yesterday", text: "The usage dashboard has a new chart for weekly active teams. Feedback welcome in the thread.", likes: 9, liked: false, replies: 2 },
  { id: 4, author: "Alan Turing", role: "Research", posted: "Yesterday", text: "Draft notes on the offline mode are up. Fair warning: they're long.", likes: 3, liked: false, replies: 0 },
];
const deleted = new Set([4]);

standIn((method, path, body) => {
  if (path === "/api/posts") return method === "GET" ? [200, posts] : [405, { detail: "Method Not Allowed" }];
  const match = path.match(/^\/api\/posts\/(\d+)\/like$/);
  if (!match) return [404, { detail: "Not Found" }];
  if (method !== "PUT") return [405, { detail: "Method Not Allowed" }];
  const post = posts.find((p) => p.id === Number(match[1]) && !deleted.has(p.id));
  if (!post) return [404, { detail: "No such post" }];
  const liked = Boolean(body?.liked);
  if (liked !== post.liked) {
    post.likes += liked ? 1 : -1;
    post.liked = liked;
  }
  return [200, { liked: post.liked, likes: post.likes }];
});
