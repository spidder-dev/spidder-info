import { componentDocs, componentsToc } from "@/lib/components";
import { readyRecipes } from "@/lib/cookbook";
import type { DocsSectionId } from "@/lib/docs";
import type { ChapterSlug } from "@/lib/learn";

/**
 * The titles of pages in search results, link previews and the browser's tab, where the page's own heading needs the
 * pages around it to make sense. In the docs "Table" is enough; in a list of search results nothing says it is
 * Python. Headings and menus keep their short names.
 *
 * The guides (lib/guides.ts) have the widest titles, for people who don't know spidder yet: a docs page or a chapter on
 * the same subject says what it adds, so that the two don't compete in the same search.
 *
 * Keep each one true of its page, unlike every other page's, and under 50 characters: " · spidder" goes after it, and
 * search results cut a title at about 60.
 */

/** Docs sections people search for. A section that isn't here is called by its heading: "Glossary · Docs". */
export const docsTitles: Partial<Record<DocsSectionId, string>> = {
  overview: "Docs: build web UIs in Python",
  "mental-model": "How it works: Python compiled to JavaScript",
  comparison: "A Python frontend framework compared with React",
  "quick-start": "Quick start: build a web UI in Python",
  styling: "Style a Python web UI with Tailwind CSS",
  forms: "Forms and input in a Python web UI",
  fastapi: "FastAPI routes and types in a Python frontend",
  pages: "Pages and routing in a Python web app",
  javascript: "Call JavaScript from a Python web UI",
  testing: "Test a Python web UI",
  library: "A UI component library for Python",
};

/** Learn chapters people search for. The rest are called by their heading: "Wires · Learn". */
export const chapterTitles: Partial<Record<ChapterSlug, string>> = {
  fastapi: "Tutorial: connect a Python page to FastAPI",
  deploy: "Deploy a Python web app to a static host",
};

/** Components whose name alone isn't what people search for. The rest follow from their name: see componentTitle. */
const componentTitles: Record<string, string> = {
  usage: "How to use the Python UI components",
  customise: "Customise the Python UI components",
  menu: "Dropdown menu component in Python",
  "theme-toggle": "Dark mode toggle component in Python",
  page: "Page layout component in Python",
  stack: "Stack layout component in Python",
  dialog: "Dialog (modal) component in Python",
  switch: "Toggle switch component in Python",
  select: "Select (dropdown) component in Python",
  combobox: "Combobox (autocomplete) component in Python",
  "multi-file-picker": "Multiple file picker component in Python",
  "data-chart": "Bar chart linked to a data table in Python",
  "chart-cell": "Small charts in table cells in Python",
  stat: "Stat card (KPI) in Python",
  "segmented-bar": "Segmented bar chart in Python",
  donut: "Donut chart in Python",
  waterfall: "Waterfall chart in Python",
  progress: "Progress bar component in Python",
  skeleton: "Skeleton loader component in Python",
  toast: "Toast notification component in Python",
  "async-view": "Loading and error states component in Python",
};

const charts: string[] = componentsToc.find((g) => g.group === "Charts")!.items.map((i) => i.id);

/** A component page's title: "Date picker component in Python" for DatePicker, "Bar chart in Python" for BarChart. */
export function componentTitle(id: string, label: string): string {
  if (componentTitles[id]) return componentTitles[id];
  const words = label.replace(/(?<=[a-z])[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`);
  return charts.includes(id) ? `${words} in Python` : `${words} component in Python`;
}

/** Recipes' titles. A recipe that isn't here is called by its heading: "Login form · Cookbook". */
const recipeTitles: Record<string, string> = {
  "signup-form": "Signup form with validation in Python",
  "login-form": "Login form in Python",
  wizard: "Multi-step form in Python",
  "search-as-you-type": "Search as you type in Python",
  "search-in-url": "Keep a search in the URL in Python",
  "dependent-dropdowns": "Dependent dropdowns in Python",
  "add-remove-rows": "Add and remove form rows in Python",
  "api-list": "Show a list from an API in a Python web app",
  crud: "Create, edit and delete (CRUD) in Python",
  "like-button": "Instant like button in Python",
  "server-table": "Table sorted and paged by the server in Python",
  "list-detail": "List and detail pages in Python",
  "load-more": "Load more button in Python",
  "profile-picture": "Profile picture upload in Python",
  "pages-with-menu": "Sidebar menu and pages in a Python web app",
  "login-gate": "Pages behind a login in a Python web app",
  "shared-cart": "Shopping cart shared across pages in Python",
  "page-titles": "Page titles and focus in a Python web app",
  "load-pages-on-visit": "Lazy-load pages in a Python web app",
  "when-something-breaks": "Error page for a Python web app",
  "undo-delete": "Delete with undo in Python",
  "unsaved-changes": "Unsaved changes bar in Python",
  "bulk-actions": "Select rows for bulk actions in Python",
  "session-timeout": "Session timeout warning in Python",
  "live-refresh": "Live data that refreshes itself in Python",
  "cart-totals": "Shopping cart totals in Python",
  "booking-dates": "Check-in and check-out dates in Python",
  "long-list": "Fast list of 5,000 rows in Python",
  chart: "Line chart from your data in Python",
  "sales-dashboard": "Sales dashboard in Python",
  "remember-settings": "Remember settings in a Python web app",
  "copy-to-clipboard": "Copy to clipboard button in Python",
  "video-player": "Video player with chapters in Python",
  "audio-playlist": "Audio playlist player in Python",
  "image-gallery": "Image gallery with a lightbox in Python",
  "light-dark-switch": "Light and dark mode switch in Python",
  "dataframe-table": "Show a pandas DataFrame as a web table",
  "fastapi-types": "Python types from your FastAPI backend",
};

/** A recipe page's title. */
export function recipeTitle(id: string, title: string): string {
  return recipeTitles[id] ?? `${title} · Cookbook`;
}

// A title for a page that isn't there is a typo, or was left behind when its page went.
const intro: string[] = componentsToc[0].items.map((i) => i.id);
for (const id of Object.keys(componentTitles)) {
  if (!componentDocs[id] && !intro.includes(id)) throw new Error(`search-titles: there is no component "${id}"`);
}
for (const id of Object.keys(recipeTitles)) {
  if (!readyRecipes.some((r) => r.id === id)) throw new Error(`search-titles: there is no recipe "${id}"`);
}
