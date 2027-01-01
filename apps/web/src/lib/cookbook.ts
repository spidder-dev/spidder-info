/**
 * The cookbook: small, complete apps for the screens every app needs. Each ready recipe is a folder in
 * spidder/cookbook/<id>/ (app.py, its tests, and mistakes/ that are meant to fail), which
 * scripts/compile-demos.sh builds, tests and photographs into public/live/cookbook/<id>/.
 *
 * Text fields take **bold**, `code` and [links](/path), as the changelog's do.
 */

import { forms } from "@/lib/recipes/forms";
import { server } from "@/lib/recipes/server";
import { structure } from "@/lib/recipes/structure";
import { ui } from "@/lib/recipes/ui";
import { browser } from "@/lib/recipes/browser";
import { media } from "@/lib/recipes/media";

export const categories = [
  { id: "forms", title: "Forms and input", blurb: "Fields, checks and the moment a user presses submit." },
  { id: "server", title: "Data from a server", blurb: "Loading, saving and what to show while you wait." },
  { id: "structure", title: "App structure", blurb: "Pages, layouts and state more than one page shares." },
  { id: "ui", title: "Everyday UI", blurb: "Dialogs, tabs, charts, timers and the other pieces apps are made of." },
  { id: "browser", title: "Browser and JavaScript", blurb: "Storage and the clipboard, through @js." },
  { id: "media", title: "Images, video and audio", blurb: "Players, playlists and galleries, driven by state." },
] as const;

export type CategoryId = (typeof categories)[number]["id"];

export type Level = "Beginner" | "Intermediate" | "Advanced";

/**
 * A stretch of app.py worth reading on its own: from the first line containing `from` to the first after it containing
 * `to`, starting `before` lines earlier when the line that is easy to find isn't the one to start on.
 */
export type KeyLines = { title: string; from: string; to: string; text: string; before?: number };

export type Recipe = {
  id: string;
  /** Its place in the cookbook, from 1. */
  number: number;
  title: string;
  /** One line, for cards and search results. */
  summary: string;
  category: CategoryId;
  level: Level;
  /**
   * Written up, built and tested. Without it, the recipe is listed as coming soon. It is kept in
   * src/lib/recipes/<category>.ts, by recipe id, and joined to its line in the list below.
   */
  ready?: {
    /** The component app.py exports, which `spidder build` mounts. */
    exportName: string;
    /** What the recipe shows, for the top of its page. */
    intro: string;
    /** The features it uses, each linking to where the docs explain it. */
    uses: { label: string; href: string }[];
    /** How tall the preview frame is on a desktop, in pixels: tall enough for the app's tallest state. */
    frameHeight: number;
    /**
     * The recipe talks to a server: its folder has server.py, a FastAPI server to run it with, and standin.js,
     * which answers the same requests in the live preview.
     */
    server?: boolean;
    /**
     * The recipe has a Router. compile-demos.sh builds it with --base and a frame.html that tells the page each
     * change of address, so the preview has an address bar with Back and Forward.
     */
    router?: boolean;
    /** Files app.py imports, such as api.py, each shown in a tab of its own. */
    files?: string[];
    keyLines: KeyLines[];
    variations: { title: string; text: string; code: string; lang?: "python" | "bash" }[];
    /** Mistakes worth knowing. `mistake` names a file in mistakes/ whose real error the page shows. */
    pitfalls: { title: string; text: string; mistake?: string; fix?: string }[];
    keyboard: { keys: string[]; action: string }[];
    /** Recipes to read next, by id. */
    related: string[];
  };
};

const list: Omit<Recipe, "ready">[] = [
  { id: "signup-form", number: 1, title: "Signup form with validation", summary: "Errors under each field once you leave it, a password checklist, and a summary when you submit too early.", category: "forms", level: "Beginner" },
  { id: "login-form", number: 2, title: "Login form", summary: "A \"Signing in…\" state, the server's error, then on to the dashboard.", category: "forms", level: "Beginner" },
  { id: "wizard", number: 3, title: "Multi-step form", summary: "Back and Next through three steps, input kept, and a review before submitting.", category: "forms", level: "Intermediate" },
  { id: "search-as-you-type", number: 4, title: "Search as you type", summary: "A list that filters while you type, with a count, a clear button and \"No results\".", category: "forms", level: "Beginner" },
  { id: "search-in-url", number: 5, title: "Search kept in the URL", summary: "The search lives in the link, so it can be shared and survives a reload and Back.", category: "forms", level: "Intermediate" },
  { id: "dependent-dropdowns", number: 6, title: "Dependent dropdowns", summary: "Pick a country and the cities change; the city resets when the country does.", category: "forms", level: "Beginner" },
  { id: "add-remove-rows", number: 7, title: "Add and remove rows", summary: "Invoice lines you add and delete, with totals that update as you type.", category: "forms", level: "Intermediate" },
  { id: "api-list", number: 8, title: "Load a list from an API", summary: "Placeholder rows while it loads, an error with Try again, and a Refresh that keeps the list on screen.", category: "server", level: "Beginner" },
  { id: "crud", number: 9, title: "Create, edit and delete", summary: "post, put and delete, with the list refreshed after each.", category: "server", level: "Intermediate" },
  { id: "like-button", number: 10, title: "Instant like button", summary: "Updates at once, and rolls back if the server says no.", category: "server", level: "Intermediate" },
  { id: "server-table", number: 11, title: "Sorting and paging on the server", summary: "Click a column and the server sorts: ?sort= and ?page= ask for one page of rows at a time.", category: "server", level: "Intermediate" },
  { id: "list-detail", number: 12, title: "List and detail page", summary: "/products/42 loads that one item, with a link back to the list.", category: "server", level: "Intermediate" },
  { id: "load-more", number: 13, title: "Load more", summary: "Fetch the next page below the last, and hide the button at the end.", category: "server", level: "Beginner" },
  { id: "profile-picture", number: 14, title: "Change your profile picture", summary: "The server checks the type and size, and the new picture shows everywhere it appears.", category: "server", level: "Intermediate" },
  { id: "pages-with-menu", number: 15, title: "Pages with a menu", summary: "An app shell: a sidebar that marks where you are, a breadcrumb, a Router and a 404 page.", category: "structure", level: "Beginner" },
  { id: "login-gate", number: 16, title: "Login gate", summary: "Private pages send you to log in, then back where you were.", category: "structure", level: "Advanced" },
  { id: "shared-cart", number: 17, title: "Shared cart across pages", summary: "Add on one page, and the count in the header updates everywhere.", category: "structure", level: "Intermediate" },
  { id: "page-titles", number: 18, title: "Page titles and focus", summary: "Each page names the browser tab, and focus moves to its heading so screen readers announce the change.", category: "structure", level: "Intermediate" },
  { id: "load-pages-on-visit", number: 19, title: "Load each page when it's visited", summary: "spidder build --split gives each page a file of its own, fetched the first time it shows.", category: "structure", level: "Intermediate" },
  { id: "when-something-breaks", number: 20, title: "When something breaks", summary: "A friendly error page instead of a blank screen.", category: "structure", level: "Intermediate" },
  { id: "undo-delete", number: 21, title: "Delete with undo", summary: "The row goes at once, and a toast offers Undo for a few seconds before it's final.", category: "ui", level: "Intermediate" },
  { id: "unsaved-changes", number: 22, title: "Unsaved changes", summary: "A Save bar that appears only when something changed, with Discard to go back.", category: "ui", level: "Intermediate" },
  { id: "bulk-actions", number: 23, title: "Select many, act on all", summary: "Checkboxes, Select all, and actions that apply to every row picked.", category: "ui", level: "Intermediate" },
  { id: "session-timeout", number: 24, title: "Session timeout warning", summary: "A minute before signing out, ask \"Still there?\" with a Stay signed in button.", category: "ui", level: "Intermediate" },
  { id: "live-refresh", number: 25, title: "Live data that refreshes itself", summary: "Reloads every 30 seconds, with a pause button and a \"last updated\" time.", category: "ui", level: "Intermediate" },
  { id: "cart-totals", number: 26, title: "Shopping cart totals", summary: "Quantities, a discount code, and money formatted properly.", category: "ui", level: "Beginner" },
  { id: "booking-dates", number: 27, title: "Booking dates", summary: "Check-in and check-out, a count of nights, and no dates in the past.", category: "ui", level: "Intermediate" },
  { id: "long-list", number: 28, title: "A long list that stays fast", summary: "5,000 people that show and search at once: only the rows on screen are built.", category: "ui", level: "Intermediate" },
  { id: "chart", number: 29, title: "A chart from your data", summary: "Revenue as a line chart: pick a range, compare it with the period before, or read it as a table.", category: "ui", level: "Intermediate" },
  { id: "sales-dashboard", number: 30, title: "A sales dashboard", summary: "Sales cards with their goals, then months, channels and quarters, all following one region filter.", category: "ui", level: "Intermediate" },
  { id: "remember-settings", number: 31, title: "Remember settings across visits", summary: "Keep them in the browser with saved_state().", category: "browser", level: "Intermediate" },
  { id: "copy-to-clipboard", number: 32, title: "Copy to clipboard", summary: "A copy button that says \"Copied!\" for two seconds.", category: "browser", level: "Beginner" },
  { id: "video-player", number: 33, title: "Video player with chapters", summary: "Your own controls, a chapter list that jumps and follows, and keys to play, skip and mute.", category: "media", level: "Intermediate" },
  { id: "audio-playlist", number: 34, title: "Audio playlist", summary: "Previous, next and a track list, the next track at the end, and Repeat.", category: "media", level: "Intermediate" },
  { id: "image-gallery", number: 35, title: "Image gallery with a lightbox", summary: "Thumbnails sized by srcset and loaded lazily, opening large with arrow keys.", category: "media", level: "Beginner" },
  { id: "light-dark-switch", number: 36, title: "A light/dark switch", summary: "Pick Light or Dark from a picture of each, or the sun-and-moon button, and the choice is kept for the next visit.", category: "ui", level: "Beginner" },
  { id: "dataframe-table", number: 37, title: "A pandas DataFrame as a table", summary: "1,240 rows stay on your server. Sort, search, turn the page, open one, or download them for Excel.", category: "server", level: "Beginner" },
  { id: "fastapi-types", number: 38, title: "Types from your FastAPI backend", summary: "spidder api writes the addresses and the types, so a field the server renames is marked in your code.", category: "server", level: "Intermediate" },
  { id: "ai-chat", number: 39, title: "AI chat", summary: "The answer appears as it is written, with Stop, Try again, and past chats kept in the browser.", category: "server", level: "Intermediate" },
  { id: "live-log", number: 40, title: "Live log", summary: "Lines appear as your server writes them, with Pause, a filter by level, and a connection that mends itself.", category: "server", level: "Advanced" },
];

/** What a ready recipe adds to its line in the list. */
export type RecipeReady = NonNullable<Recipe["ready"]>;

const files: Record<CategoryId, Record<string, RecipeReady>> = { forms, server, structure, ui, browser, media };
for (const [category, file] of Object.entries(files)) {
  for (const id of Object.keys(file)) {
    const line = list.find((r) => r.id === id);
    if (!line) throw new Error(`cookbook: src/lib/recipes/${category}.ts has "${id}", which is not in the list`);
    if (line.category !== category) throw new Error(`cookbook: "${id}" belongs in src/lib/recipes/${line.category}.ts`);
  }
}
const written: Record<string, RecipeReady> = Object.assign({}, ...Object.values(files));

export const recipes: Recipe[] = list.map((r) => (written[r.id] ? { ...r, ready: written[r.id] } : r));

export type ReadyRecipe = Recipe & { ready: RecipeReady };

export const readyRecipes = recipes.filter((r): r is ReadyRecipe => r.ready !== undefined);

export function recipeHref(id: string): string {
  return `/cookbook/${id}`;
}

export function categoryOf(id: CategoryId) {
  return categories.find((c) => c.id === id)!;
}

/** The lines of `code` a KeyLines names, 1-based and inclusive. Throws if they aren't there, so a stale excerpt fails the build. */
export function linesOf(code: string, keyLines: KeyLines): { start: number; end: number } {
  const lines = code.split("\n");
  const found = lines.findIndex((l) => l.includes(keyLines.from));
  if (found === -1) throw new Error(`cookbook: "${keyLines.from}" is not in the recipe`);
  const end = lines.findIndex((l, i) => i >= found && l.includes(keyLines.to));
  if (end === -1) throw new Error(`cookbook: "${keyLines.to}" is not after "${keyLines.from}"`);
  return { start: found + 1 - (keyLines.before ?? 0), end: end + 1 };
}
