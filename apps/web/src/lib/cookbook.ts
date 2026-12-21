/**
 * The cookbook: small, complete apps for the screens every app needs. Each ready recipe is a folder in
 * spidder/cookbook/<id>/ (app.py, its tests, and mistakes/ that are meant to fail), which
 * scripts/compile-demos.sh builds, tests and photographs into public/live/cookbook/<id>/.
 *
 * Text fields take **bold**, `code` and [links](/path), as the changelog's do.
 */

export const categories = [
  { id: "forms", title: "Forms and input", blurb: "Fields, checks and the moment a user presses submit." },
  { id: "server", title: "Data from a server", blurb: "Loading, saving and what to show while you wait." },
  { id: "structure", title: "App structure", blurb: "Pages, layouts and state more than one page shares." },
  { id: "ui", title: "Everyday UI", blurb: "Dialogs, tabs, timers and the other pieces apps are made of." },
  { id: "browser", title: "Browser and JavaScript", blurb: "Storage, the clipboard and JavaScript libraries, through @js." },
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
  /** Its place in the cookbook, 1 to 30. */
  number: number;
  title: string;
  /** One line, for cards and search results. */
  summary: string;
  category: CategoryId;
  level: Level;
  /** Written up, built and tested. Without it, the recipe is listed as coming soon. */
  ready?: {
    /** The component app.py exports, which `spidder build` mounts. */
    exportName: string;
    /** What the recipe shows, for the top of its page. */
    intro: string;
    /** The features it uses, each linking to where the docs explain it. */
    uses: { label: string; href: string }[];
    /** How tall the preview frame is on a desktop, in pixels: tall enough for the app's tallest state. */
    frameHeight: number;
    keyLines: KeyLines[];
    variations: { title: string; text: string; code: string }[];
    /** Mistakes worth knowing. `mistake` names a file in mistakes/ whose real error the page shows. */
    pitfalls: { title: string; text: string; mistake?: string; fix?: string }[];
    keyboard: { keys: string[]; action: string }[];
    /** Recipes to read next, by id. */
    related: string[];
  };
};

export const recipes: Recipe[] = [
  {
    id: "signup-form",
    number: 1,
    title: "Signup form with validation",
    summary: "Errors under each field once you leave it, a password checklist, and a summary when you submit too early.",
    category: "forms",
    level: "Beginner",
    ready: {
      exportName: "SignupForm",
      intro:
        "A signup card that checks as you go without nagging. Each field keeps quiet until you leave it, then says exactly what is wrong. The password shows its rules as a checklist that ticks off while you type. Press **Create account** too early and a summary tells you how many fields are left; fill everything in and you are welcomed by name.",
      uses: [
        { label: "state", href: "/docs/state" },
        { label: "Computed values", href: "/docs/computed" },
        { label: "Forms", href: "/docs/forms" },
        { label: "Events", href: "/docs/events" },
        { label: "TextField", href: "/components/text-field" },
        { label: "Checkbox", href: "/components/checkbox" },
        { label: "Alert", href: "/components/alert" },
        { label: "Card", href: "/components/card" },
      ],
      frameHeight: 760,
      keyLines: [
        {
          title: "Every check is a plain function",
          from: "def email_error",
          to: 'return ""',
          text: "A rule takes the value and returns the message to show, or an empty string when the value is fine. It knows nothing about the page, so you can read it, reuse it on a server, and test it on its own.",
        },
        {
          title: "One dict of errors, worked out from the state",
          from: "errors = {",
          to: "count = len(",
          text: "These lines run again whenever a value they read changes, so `errors` is always up to date as the user types. `visible` decides which of them to show, and `count` feeds the summary. There is no separate \"validate\" step to forget to call.",
        },
        {
          title: "Show an error only after the user leaves the field",
          from: "def visible",
          to: "return shown",
          text: "Nobody wants \"Enter your email address\" while they are still typing it. A field's error appears once the user has been in it and left (the `left` set), or once they press submit (`tried`). After that it updates live, so it disappears the moment the value is right.",
        },
        {
          title: "Handlers are plain functions",
          from: "def leave(field):",
          to: "set_done(False)",
          text: "A `def` in the component that calls a setter is an event handler. `leave` records that the user has been in a field and left it: `left | {field}` is a new set with the field added, given to the setter, since state is never changed in place. `submit` marks the form as tried and finishes it only when nothing is left to fix; `restart` empties everything for **Start over**.",
        },
        {
          title: "Leaving a field",
          from: "TextField(",
          to: 'on_blur=lambda: leave("email"),',
          text: "`on_blur` runs when focus leaves the box, which is the moment to start showing its error. `autocomplete` tells the browser what each field is, so it can fill in the name and email and offer to save a new password.",
        },
        {
          title: "Submit always works, and says what is left",
          from: "on_submit=submit,",
          to: "else None,",
          before: 1,
          text: "The button is never disabled: a disabled button can't tell anyone, least of all a screen reader user, why it won't work. Pressing it marks the form as tried, which shows every error, and the `Alert` (with `role=\"alert\"`, so it is read out) counts what is left. With nothing left, `done` turns true and the card becomes the welcome.",
        },
        {
          title: "One view or the other",
          from: "return Welcome(",
          to: ") if done else Card(",
          text: "A component returns its view once, at the end, so the choice between two views goes in it, as a conditional expression: spidder swaps the welcome in for the form when `done` changes, and back again on **Start over**.",
        },
      ],
      variations: [
        {
          title: "Send it to your server",
          text: "Swap `set_done` for a `post`. The button shows a spinner while it sends, the welcome waits for the server, and a refusal (an email already in use, say) appears above the button. An incomplete form is never sent.",
          code: `# In SignupForm, under the other state:
create, creating, create_error = post("/api/signup", then=lambda account: set_done(True))

# submit sends instead of finishing at once:
def submit():
    set_tried(True)
    if count == 0:
        create({"name": name, "email": email, "password": password})

# And above the button:
Alert("Could not create your account", create_error, tone="error") if create_error else None,
Button("Create account", type="submit", loading=creating, className="mt-1 w-full"),`,
        },
        {
          title: "Ask for the password twice",
          text: "One more value, one more rule in the dict, one more field. The summary counts it with no other change, because it counts the dict.",
          code: `confirm, set_confirm = state("")

errors = {
    # ...the four above, then:
    "confirm": "" if confirm == password else "The passwords don't match.",
}

TextField(confirm, on_input=set_confirm, label="Confirm password", type="password",
          autocomplete="new-password", hint="Type it once more.", error=shown["confirm"],
          on_blur=lambda: leave("confirm")),`,
        },
        {
          title: "Disable the button until the form is complete",
          text: "If your design calls for it, it is one argument. Keep the errors visible as the user types, though: a grey button with no reason given is the most common way forms lose people.",
          code: `Button("Create account", type="submit", disabled=count > 0, className="mt-1 w-full"),`,
        },
      ],
      pitfalls: [
        {
          title: "Returning early from the component",
          text: "It is the first thing most people try for \"show the welcome when done\". An `if` in the body can work out values, but a component returns its view once, at the end, so that spidder can swap parts of it in place. The compiler stops you and says what to write instead.",
          mistake: "early_return",
          fix: `return (
    p("Welcome aboard!") if done
    else Button("Create account", on_click=lambda: set_done(True))
)`,
        },
        {
          title: "Adding to the set you already have",
          text: "`left.add(\"name\")` looks right, but it changes the set in place, and nothing on the page would hear about it. The compiler refuses it. Make a new set and give it to the setter.",
          mistake: "set_add",
          fix: `on_blur=lambda: set_left(left | {"name"})`,
        },
        {
          title: "An error line that pushes the button down",
          text: "If an error appears below a field when it loses focus, everything under it moves. Click **Create account** straight from a field and the button slides away between pressing the mouse and letting go, so the click is lost. Here every field has a hint that its error replaces, and the password's checklist turns red in place, so nothing below ever moves.",
        },
      ],
      keyboard: [
        { keys: ["Tab"], action: "Next field, then the checkbox and the button" },
        { keys: ["Shift", "Tab"], action: "Previous field" },
        { keys: ["Space"], action: "Tick or untick the terms" },
        { keys: ["Enter"], action: "Submit, from any field" },
      ],
      related: ["login-form", "wizard", "add-remove-rows"],
    },
  },
  { id: "login-form", number: 2, title: "Login form", summary: "A \"Signing in…\" state, the server's error, then on to the dashboard.", category: "forms", level: "Beginner" },
  { id: "wizard", number: 3, title: "Multi-step form", summary: "Back and Next through three steps, input kept, and a review before submitting.", category: "forms", level: "Intermediate" },
  { id: "search-as-you-type", number: 4, title: "Search as you type", summary: "A list that filters while you type, with a count, a clear button and \"No results\".", category: "forms", level: "Beginner" },
  { id: "search-in-url", number: 5, title: "Search kept in the URL", summary: "The search lives in the link, so it can be shared and survives a reload and Back.", category: "forms", level: "Intermediate" },
  { id: "dependent-dropdowns", number: 6, title: "Dependent dropdowns", summary: "Pick a country and the cities change; the city resets when the country does.", category: "forms", level: "Beginner" },
  { id: "add-remove-rows", number: 7, title: "Add and remove rows", summary: "Invoice lines you add and delete, with totals that update as you type.", category: "forms", level: "Intermediate" },
  { id: "api-list", number: 8, title: "Load a list from an API", summary: "Loading, an error with Retry, and a Refresh button.", category: "server", level: "Beginner" },
  { id: "crud", number: 9, title: "Create, edit and delete", summary: "post, put and delete, with the list refreshed after each.", category: "server", level: "Intermediate" },
  { id: "like-button", number: 10, title: "Instant like button", summary: "Updates at once, and rolls back if the server says no.", category: "server", level: "Intermediate" },
  { id: "sortable-table", number: 11, title: "Sortable table with pages", summary: "Click a column to sort, and page through the rows.", category: "server", level: "Intermediate" },
  { id: "list-detail", number: 12, title: "List and detail page", summary: "/products/42 loads that one item, with a link back to the list.", category: "server", level: "Intermediate" },
  { id: "load-more", number: 13, title: "Load more", summary: "Fetch the next page below the last, and hide the button at the end.", category: "server", level: "Beginner" },
  { id: "image-upload", number: 14, title: "Image upload", summary: "A preview before uploading, a progress bar, and checks on size and type.", category: "server", level: "Intermediate" },
  { id: "pages-with-menu", number: 15, title: "Pages with a menu", summary: "A Router, the current page marked in the menu, and a 404 page.", category: "structure", level: "Beginner" },
  { id: "login-gate", number: 16, title: "Login gate", summary: "Private pages send you to log in, then back where you were.", category: "structure", level: "Advanced" },
  { id: "shared-cart", number: 17, title: "Shared cart across pages", summary: "Add on one page, and the count in the header updates everywhere.", category: "structure", level: "Intermediate" },
  { id: "app-layout", number: 18, title: "App layout", summary: "A header and sidebar that stay while the pages change under them.", category: "structure", level: "Intermediate" },
  { id: "split-into-files", number: 19, title: "Splitting an app into files", summary: "components/, pages/ and shared helpers, imported cleanly.", category: "structure", level: "Beginner" },
  { id: "when-something-breaks", number: 20, title: "When something breaks", summary: "A friendly error page instead of a blank screen.", category: "structure", level: "Intermediate" },
  { id: "confirm-delete", number: 21, title: "Confirm before delete", summary: "A Dialog to confirm, then a toast that says it's done.", category: "ui", level: "Beginner" },
  { id: "settings-tabs", number: 22, title: "Settings page with tabs", summary: "Tabs, switches, selects and an accordion together, with Save.", category: "ui", level: "Intermediate" },
  { id: "todos-with-filters", number: 23, title: "Todo list with filters", summary: "All, Active and Done, with counts and \"Clear completed\".", category: "ui", level: "Beginner" },
  { id: "countdown", number: 24, title: "Countdown timer", summary: "Start, pause and reset; it stops by itself when you leave the page.", category: "ui", level: "Intermediate" },
  { id: "auto-refresh", number: 25, title: "Auto-refreshing dashboard", summary: "Reloads every 30 seconds, with a pause button and a \"last updated\" time.", category: "ui", level: "Intermediate" },
  { id: "cart-totals", number: 26, title: "Shopping cart totals", summary: "Quantities, a discount code, and money formatted properly.", category: "ui", level: "Beginner" },
  { id: "booking-dates", number: 27, title: "Booking dates", summary: "Check-in and check-out, a count of nights, and no dates in the past.", category: "ui", level: "Intermediate" },
  { id: "remember-settings", number: 28, title: "Remember settings across visits", summary: "Save to the browser's local storage through @js.", category: "browser", level: "Intermediate" },
  { id: "copy-to-clipboard", number: 29, title: "Copy to clipboard", summary: "A copy button that says \"Copied!\" for two seconds.", category: "browser", level: "Beginner" },
  { id: "chart", number: 30, title: "A chart from your data", summary: "Chart.js through @js, redrawn when the data changes.", category: "browser", level: "Advanced" },
];

export type ReadyRecipe = Recipe & { ready: NonNullable<Recipe["ready"]> };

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
