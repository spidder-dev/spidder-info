// Tells search engines which pages of spidder.in are new, changed or gone, so they needn't find out by visiting.
// The deploy workflow (.github/workflows/deploy.yml) runs it once the site is live:
//
//   node deploy/indexnow.mjs STATE.json
//
// It uses IndexNow (https://www.indexnow.org/documentation): one request, which reaches Bing and the other search
// engines that take part. Google doesn't.
//
// It reads every page in the sitemap and compares its title, description and text with STATE.json, what it told them
// last time. Without that file it sends every page. It writes the file only when the request was accepted, so a page
// that couldn't be sent is sent after the next deploy. It never fails the deploy: the site is already live.

import { createHash } from "node:crypto";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";

/** Proves that the request comes from spidder.in, which serves it as /<key>.txt (apps/web/public). Public, not a secret. */
const KEY = "fe6720e0cb04bb7f80ea019abb610081";
const SITE = process.env.SITE_URL ?? "https://spidder.in";
const ENDPOINT = process.env.INDEXNOW_ENDPOINT ?? "https://api.indexnow.org/indexnow";

/** Shows on the run's page in GitHub. On one line: GitHub reads a line that starts with "::" as a command. */
const warn = (message) => console.log(`::warning title=IndexNow::${message.replace(/\s+/g, " ")}`);

/** A page's status and text, trying twice. */
async function get(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(20_000) });
      if (response.status < 500 || attempt === 2) return { status: response.status, body: await response.text() };
    } catch (error) {
      if (attempt === 2) return { status: 0, body: String(error) };
    }
  }
}

/** A fingerprint of what a reader and a search result see: not the scripts, nor the menus, which change with every page. */
function fingerprint(html) {
  const first = (pattern) => html.match(pattern)?.[1] ?? "";
  const text = (first(/<article\b[^>]*>([^]*)<\/article>/) || first(/<main\b[^>]*>([^]*)<\/main>/))
    .replace(/<(script|style|nav|button|svg)\b[^]*?<\/\1>/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ");
  const head = [first(/<title>([^<]*)/), first(/<meta name="description" content="([^"]*)/)];
  return createHash("sha256").update(JSON.stringify([...head, text])).digest("hex").slice(0, 16);
}

/** Runs `work` on every item, a few at a time, so that the site stays quick for its visitors. */
async function each(items, work) {
  const queue = [...items];
  await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await work(queue.shift()); }));
}

/** What was sent last time, as { url: fingerprint }. Nothing, if the file is missing or damaged. */
function readState(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return {};
  }
}

async function main(file) {
  const before = readState(file);
  const now = {};
  const send = [];

  const sitemap = await get(`${SITE}/sitemap.xml`);
  const urls = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (sitemap.status !== 200 || urls.length === 0) return warn(`the sitemap answered ${sitemap.status} with ${urls.length} pages: nothing sent`);
  const key = await get(`${SITE}/${KEY}.txt`);
  if (key.status !== 200 || key.body.trim() !== KEY) return warn(`/${KEY}.txt answered ${key.status}, not the key: nothing sent`);

  await each(urls, async (url) => {
    const page = await get(url.replace(/^https:\/\/spidder\.in/, SITE));
    if (page.status !== 200) {
      warn(`${url} is in the sitemap but answered ${page.status}: not sent`);
      if (before[url]) now[url] = before[url];
      return;
    }
    now[url] = fingerprint(page.body);
    if (now[url] !== before[url]) send.push(url);
  });
  await each(Object.keys(before).filter((url) => !urls.includes(url)), async (url) => {
    const { status } = await get(url.replace(/^https:\/\/spidder\.in/, SITE));
    if (status >= 300 && status < 500) send.push(url);
    else now[url] = before[url];
  });

  if (send.length === 0) return console.log(`All ${urls.length} pages are as they were: nothing to tell.`);
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: "spidder.in", key: KEY, keyLocation: `https://spidder.in/${KEY}.txt`, urlList: send.sort() }),
    signal: AbortSignal.timeout(30_000),
  });
  // 202: accepted, and the key will be checked later.
  if (response.status !== 200 && response.status !== 202) {
    return warn(`${ENDPOINT} answered ${response.status} to ${send.length} pages: they will be sent after the next deploy. ${(await response.text()).slice(0, 300)}`);
  }
  writeFileSync(file, JSON.stringify(now));
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, "sent=true\n");
  console.log(`Told search engines about ${send.length} of ${urls.length} pages (${response.status}):\n${send.join("\n")}`);
}

await main(process.argv[2]).catch((error) => warn(`${error}: nothing sent`));
