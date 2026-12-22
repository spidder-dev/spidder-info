import { chapterIndex, type ChapterSlug } from "./learn";

/**
 * Learn's practice projects: apps grouped by topic, each mixing two or three concepts, with tasks to practise on.
 *
 * Most are written for the site, in spidder/practice/. The last group is the compiler repo's own
 * examples/, which `pnpm demos` copies into spidder/examples/. `pnpm demos` compiles both. The notes
 * and tasks below describe that code: keep them true when it changes.
 */
export type Example = {
  /** The file name without `.py`, and the page's id. */
  id: string;
  title: string;
  /** Where the file is: spidder/practice/ or spidder/examples/. */
  folder: "practice" | "examples";
  /** The component the page mounts: the file's last one. */
  exportName: string;
  /** One line: what the app is. */
  summary: string;
  /** The two or three ideas it puts together. */
  concepts: string[];
  /** How it works: what to look at in the code. `code` spans are written in backticks. */
  notice: string[];
  /** Changes to make yourself, each with a hint. */
  practise: { task: string; hint: string }[];
  /** Other files it needs, relative to its folder, shown after the entry. */
  files?: string[];
  /** JSON files it fetches, relative to the site's public/: shown, and named in how to run it. */
  data?: string[];
  /**
   * The backend it sends to, relative to its folder: shown, and named in how to run it. On the page, the stand-in
   * server in StandInApi answers in its place.
   */
  server?: string;
  /** Tutorial chapters that teach what it uses. */
  chapters: ChapterSlug[];
  /**
   * The cookbook recipe that builds the same kind of screen for a real app, by id. Both pages link to the other:
   * the example teaches the ideas, the recipe is the pattern to copy.
   */
  recipe?: string;
};

export const exampleGroups: { group: string; intro: string; examples: Example[] }[] = [
  {
    group: "State and events",
    intro: "Values that change, the clicks and typing that change them, and values worked out from them.",
    examples: [
      {
        id: "tip",
        title: "Tip calculator",
        folder: "practice",
        exportName: "TipCalculator",
        summary: "Split a bill: type the amount, pick a tip, set how many people, and see what each one pays.",
        concepts: ["State", "Events", "Computed values"],
        notice: [
          "Three pieces of state: `bill`, `tip` and `people`. Everything else is worked out from them.",
          "`tip_amount`, `total` and `each` are plain assignments in the body. Each is a live value, recalculated when what it reads changes.",
          "`input(type=\"number\", on_input=set_bill)` passes a setter straight in. A number field gives a number, or `None` while it is empty, which is why the code reads `bill or 0`.",
          "The tip buttons come from a list comprehension over `TIPS`, and `on_click=lambda: set_tip(t)` remembers each button's own `t`.",
          "`money()` is a helper function at the top of the file, and `{amount:,.2f}` formats the way Python does.",
        ],
        practise: [
          {
            task: "Disable the + button at 20 people, the way − is disabled at 1.",
            hint: "`disabled=people == 20` on the + button.",
          },
          {
            task: "Add a custom tip: a number field where someone types their own percentage.",
            hint: "A second number `input` with `value=tip` and `on_input=set_tip`. It can give `None` when empty, so compute with `(tip or 0)`.",
          },
          {
            task: "Round each person's share up to whole dollars, and show how much the rounding adds.",
            hint: "`-(-each // 1)` rounds up, because `//` rounds down. The extra is that minus `each`. Put both in the body as computed values.",
          },
        ],
        chapters: ["live-values", "events", "computed"],
      },
      {
        id: "quiz",
        title: "Quiz",
        folder: "practice",
        exportName: "Quiz",
        summary: "Four questions, one at a time: pick an answer, see if you were right, and get a score at the end.",
        concepts: ["State", "Conditional rendering", "Lists"],
        notice: [
          "`finished` decides which of two whole views is on the page: the score, or the current question.",
          "`picked` is `-1` until an answer is chosen. Then `answered` turns true, the buttons are disabled, and their classes show right and wrong.",
          "`for i, option in enumerate(question[\"options\"])` gives each answer its position, which is compared with `question[\"answer\"]`.",
          "One click runs two setters in order: `lambda: (set_picked(i), set_score(...))`.",
          "`QUESTIONS[min(index, len(QUESTIONS) - 1)]` never reads past the end, even while the score shows.",
        ],
        practise: [
          {
            task: "Add a fifth question.",
            hint: "Add a dict to `QUESTIONS`. Nothing else changes: the counts all read `len(QUESTIONS)`.",
          },
          {
            task: "Show a progress bar of how far through the quiz you are.",
            hint: "`from spidder.ui import Progress`, then `Progress(round(index / len(QUESTIONS) * 100))` above the question.",
          },
          {
            task: "Let people skip a question, scoring nothing for it.",
            hint: "A Skip button with the same `on_click` as Next, shown only while `not answered`: `button(...) if not answered else None`.",
          },
        ],
        chapters: ["live-values", "conditionals", "lists"],
      },
    ],
  },
  {
    group: "Lists and forms",
    intro: "Lists kept in state, rows with keys, and forms that add to them, filter them and sort them.",
    examples: [
      {
        id: "shopping",
        title: "Shopping list",
        folder: "practice",
        exportName: "ShoppingList",
        summary: "Add items with a quantity, tick them off, filter by what's left, and clear what you bought.",
        concepts: ["Lists and keys", "Forms", "Computed values"],
        notice: [
          "`form(on_submit=...)` adds an item when Enter is pressed or Add is clicked, and the page never reloads.",
          "The submit handler is a tuple of setters behind a condition: nothing happens while the name is blank.",
          "`shown` and `left` are worked out from `items` and `showing`. There is no second list to keep in sync.",
          "Ticking a row builds a new list with one changed dict: `{**i, \"bought\": ticked}`. `key=item[\"id\"]` keeps the row, so only its classes change.",
          "A checkbox's `on_change` gives `True` or `False`, never an event object.",
        ],
        practise: [
          {
            task: "Add + and − buttons to each row that change its quantity.",
            hint: "The same shape as the checkbox: `set_items([{**i, \"qty\": i[\"qty\"] + 1} if i[\"id\"] == item[\"id\"] else i for i in items])`.",
          },
          {
            task: "Under All, show bought items after the others.",
            hint: "`sorted(..., key=lambda i: i[\"bought\"])`: `False` sorts before `True`, and sorted is stable, so the order inside each part stays.",
          },
          {
            task: "Refuse an item that's already on the list.",
            hint: "`any([i[\"name\"].lower() == name.strip().lower() for i in items])` is true for a repeat. Add `and not ...` to the condition that guards the submit.",
          },
        ],
        chapters: ["lists", "forms", "computed"],
      },
      {
        id: "contacts",
        title: "Contact finder",
        folder: "practice",
        exportName: "ContactFinder",
        summary: "Search as you type, narrow to one city, and sort by name or by city.",
        concepts: ["Forms", "Lists", "Sorting"],
        notice: [
          "Three pieces of state drive one computed list, `found`: a filter for the search and the city, then `sorted` with `key=lambda c: c[sort_by]`.",
          "`c[sort_by]` reads a key known only when the app runs, as Python does.",
          "A `select`'s `on_change` gives the picked option's value, so `on_change=set_city` is all it takes.",
          "`Avatar` comes from `spidder.ui`: the same name always gets the same colour.",
        ],
        practise: [
          {
            task: "Add a Z to A option that reverses the order.",
            hint: "A `reverse` state and a checkbox, then `sorted(..., key=..., reverse=reverse)`.",
          },
          {
            task: "Click a contact to see them in a panel under the list.",
            hint: "A `picked` state holding an id, a button in each row that sets it, and `Panel(...) if picked else None`, as the book finder does.",
          },
          {
            task: "Filter by role too.",
            hint: "A `ROLES` list, a third `select`, and one more `and` in the comprehension.",
          },
        ],
        chapters: ["forms", "lists", "python"],
        recipe: "search-as-you-type",
      },
    ],
  },
  {
    group: "Components and callbacks",
    intro: "Splitting a page into components that take props, and callbacks that let a child tell its parent something.",
    examples: [
      {
        id: "board",
        title: "Task board",
        folder: "practice",
        exportName: "Board",
        summary: "Three columns of cards. Move a card left or right, or add a new one to To do.",
        concepts: ["Components and props", "Callbacks", "Lists"],
        notice: [
          "Three components: `Board` owns the tasks, `Column` shows some of them, and `TaskCard` shows one.",
          "The card only says \"move task 3 one step right\": `on_move(task[\"id\"], 1)`. It doesn't know how tasks are stored.",
          "`Column` passes `on_move` on unchanged. Only `Board` changes state, in the one lambda that knows how.",
          "`Callable[[int, int], None]` is checked at every call: calling `on_move` with one argument is a compile error.",
          "`TaskCard(task, ..., key=task[\"id\"])` is a component used as a row, keyed like an element.",
        ],
        practise: [
          {
            task: "Add a Delete button to each card.",
            hint: "A second callback, `on_delete: Callable[[int], None]`, passed from `Board` through `Column` to `TaskCard`, as `on_move` is.",
          },
          {
            task: "Let the form choose the tag: Feature or Bug.",
            hint: "A `tag` state and a `select` in the form, then `\"tag\": tag` when adding.",
          },
          {
            task: "Show how many tasks are done above the board.",
            hint: "`len([t for t in tasks if t[\"stage\"] == 2])` in `Board`'s body.",
          },
        ],
        chapters: ["props", "children-callbacks", "lists"],
      },
      {
        id: "review",
        title: "Review form",
        folder: "practice",
        exportName: "Review",
        summary: "Rate food, service and price with stars, add a comment, and send it.",
        concepts: ["Components and props", "Callbacks", "Conditional rendering"],
        notice: [
          "`StarRating` is written once and used three times, each with its own value and callback.",
          "`on_rate=set_food` passes a setter as the callback: the star's number goes straight into state.",
          "The form keeps the ratings; the stars only show them. That makes the average and the Send button easy.",
          "`sent` swaps the whole form for a thank-you, and Write another sets everything back.",
          "`\"★\" * round(average)` repeats a string, as in Python.",
        ],
        practise: [
          {
            task: "Click the star you already picked to clear that rating.",
            hint: "In `StarRating`: `on_click=lambda: on_rate(0 if n == value else n)`.",
          },
          {
            task: "Add a fourth rating, Atmosphere.",
            hint: "One more state and one more `StarRating(...)`, add it to the list `rated` reads, and make `ready` check for 4.",
          },
          {
            task: "Show a word beside each rating: Poor, Fair, Good, Great, Superb.",
            hint: "A `WORDS` list at the top of the file, and `WORDS[value - 1] if value else \"\"` in `StarRating`.",
          },
        ],
        chapters: ["props", "children-callbacks", "conditionals"],
      },
    ],
  },
  {
    group: "Time and data",
    intro: "Timers that start and stop with a component, and data loaded from a server.",
    examples: [
      {
        id: "focus",
        title: "Focus timer",
        folder: "practice",
        exportName: "FocusTimer",
        summary: "25 minutes of focus, 5 of rest, a progress bar, and a count of sessions done.",
        concepts: ["Lifetime and timers", "State", "Conditional rendering"],
        notice: [
          "The ticking lives in `Ticker`, which is on the page only while the timer runs. Pause, and it leaves, so its `every(1, ...)` stops by itself.",
          "There is no interval to clear and nothing to forget: a timer belongs to its component.",
          "`on_tick` counts down, and at zero it switches between focus and rest in one tuple of setters.",
          "Order matters in that tuple: a setter changes its value at once, so `set_resting` comes last, after the calls that read `resting`. Put it first and Skip would start another 25 minutes.",
          "`f\"{seconds // 60:02d}:{seconds % 60:02d}\"` pads with zeros, as in Python.",
          "Skip switches modes straight away, so you can see the rest timer without waiting 25 minutes.",
        ],
        practise: [
          {
            task: "Show a ✓ for each session done today.",
            hint: "`\"✓\" * done`: a string times a number repeats it.",
          },
          {
            task: "Let someone pick 15, 25 or 50 minutes of focus.",
            hint: "A `focus_minutes` state and three buttons. Use `focus_minutes * 60` everywhere the code uses `FOCUS`.",
          },
          {
            task: "After every fourth focus session, rest for 15 minutes instead of 5.",
            hint: "When a focus session ends, `done % 4 == 3` means it was the fourth. Pick `15 * 60` instead of `REST` then, in the `set_left` that comes before `set_done`.",
          },
        ],
        chapters: ["lifetime", "live-values", "conditionals"],
      },
      {
        id: "books",
        title: "Book finder",
        folder: "practice",
        exportName: "BookFinder",
        summary: "A list of books loaded as JSON, filtered as you type, and each book's details loaded when you pick it.",
        concepts: ["Fetching data", "Lists", "Conditional rendering"],
        notice: [
          "`books, loading, error = fetch(...)` gives the data and where the request is. `AsyncView` shows a spinner, an error or the list.",
          "`fetch(f\"/practice/books/{book_id}.json\")` reads a prop. Pick another book, and it fetches again by itself, cancelling a request that is still out.",
          "`books or []` gives the filter an empty list while the data is loading.",
          "`BookDetails(picked) if picked else ...`: the details component, and its request, exist only once a book is picked.",
        ],
        practise: [
          {
            task: "Add a Clear button that empties the search and sets the genre back to All.",
            hint: "`on_click=lambda: (set_query(\"\"), set_genre(\"All\"))`.",
          },
          {
            task: "Show how many books are in each genre on its button, such as Science (2).",
            hint: "Inside the comprehension that makes the buttons: `len([b for b in (books or []) if g == \"All\" or b[\"genre\"] == g])`.",
          },
          {
            task: "Add a seventh book.",
            hint: "No code changes: add it to books.json and write books/7.json. The list and the details come from the files.",
          },
        ],
        data: ["practice/books.json", "practice/books/1.json"],
        chapters: ["fetching", "lists", "conditionals"],
      },
      {
        id: "team",
        title: "Team, loaded from a server",
        folder: "examples",
        exportName: "Team",
        summary: "A list fetched as JSON, details fetched for whoever you pick, and a clock that ticks.",
        concepts: ["Fetching data", "Lifetime and timers", "Component library"],
        notice: [
          "`team, loading, error, reload = fetch(\"/team.json\")` gives the data and its state, and a function that fetches again.",
          "`fetch(f\"/team/{member_id}.json\")` reads a prop, so picking someone else fetches again by itself.",
          "`every(1, ...)` ticks while the clock is on the page and stops when it leaves.",
          "`AsyncView` shows a spinner, an error or the list.",
        ],
        practise: [
          {
            task: "Highlight the person who is picked.",
            hint: "A class that depends on `person[\"id\"] == picked` on each row's button.",
          },
          {
            task: "Stop the clock at one minute.",
            hint: "`every(1, lambda: set_seconds(seconds + 1) if seconds < 60 else None)`.",
          },
        ],
        data: ["team.json", "team/1.json"],
        chapters: ["fetching", "lifetime", "library"],
        recipe: "api-list",
      },
      {
        id: "uploads",
        title: "Photo uploads",
        folder: "examples",
        exportName: "Uploads",
        summary: "Pick or drop photos, see them before they go, and upload them to an album with progress and a Cancel button.",
        concepts: ["Files and uploads", "Sending data", "Lists and keys"],
        notice: [
          "`input(type=\"file\", accept=\"image/*\", multiple=True, on_change=...)` gives the photos picked, each a dict of `name`, `size` and `type`.",
          "`on_drop=lambda dropped: ...` takes photos dropped on the dashed area. `on_dragenter` and `on_dragleave` light it up, and run only at its edge, so it doesn't flicker.",
          "`img(src=preview(f))` shows each photo before it is sent, and spidder frees the picture when the row goes.",
          "`upload({\"album\": album, \"photos\": files})` sends a multipart form: the album as text, a `photos` field per photo. The fifth name, `progress`, sets the bar's width.",
          "`on_click=upload.cancel` stops the upload: no error shows, and `then=` doesn't run, so the photos stay.",
          "On this page, a stand-in server in your browser plays `api/photo_server.py`, and takes uploads at about 300 KB a second so you can watch them.",
        ],
        practise: [
          {
            task: "Show how much the chosen photos weigh in all, under the grid.",
            hint: "`p(f\"{sum([f['size'] for f in files]) / 1000:.0f} KB in all\")`, shown only `if files`.",
          },
          {
            task: "Turn away photos larger than 5 MB.",
            hint: "Add `and f[\"size\"] <= 5_000_000` to the conditions in both `on_drop` and `on_change`.",
          },
          {
            task: "Add a Clear button that removes every photo, disabled while an upload is out.",
            hint: "`button(\"Clear\", disabled=uploading, on_click=lambda: set_files([]))`, beside Upload and Cancel.",
          },
        ],
        server: "api/photo_server.py",
        chapters: ["uploads", "sending", "forms"],
      },
    ],
  },
  {
    group: "Full apps",
    intro: "Apps split into files, and built from the component library that ships with spidder.",
    examples: [
      {
        id: "dashboard",
        title: "Dashboard, in three files",
        folder: "examples",
        exportName: "Dashboard",
        summary: "Two goals with progress, using components imported from other files.",
        concepts: ["Multiple files", "Components and props", "State"],
        notice: [
          "`from parts import Button, Card` and `from widgets.stat import Stat` import the Python way.",
          "Each file is compiled with the app and checked against the others: a wrong prop is an error at your line.",
        ],
        practise: [
          {
            task: "Add a third goal: 8 hours of sleep.",
            hint: "A `sleep` state, another `Stat(\"Sleep\", sleep, 8)` in the card, and a button that adds one.",
          },
          {
            task: "Add a Reset button that sets every goal back to 0.",
            hint: "`on_click=lambda: (set_cups(0), set_steps(0))`.",
          },
        ],
        files: ["parts.py", "widgets/stat.py"],
        chapters: ["files", "props"],
      },
      {
        id: "gallery",
        title: "Settings page",
        folder: "examples",
        exportName: "Gallery",
        summary: "Tabs, text fields, a select, a checkbox and a switch, with no classes of its own.",
        concepts: ["Component library", "Forms", "State"],
        notice: [
          "Every control comes from `spidder.ui`, already styled and accessible.",
          "`on_input=lambda v: (set_name(v), set_saved(False))` runs two setters in order.",
        ],
        practise: [
          {
            task: "Disable Save while there is nothing new to save.",
            hint: "`disabled=saved` on the Save button: every change already sets `saved` back to `False`.",
          },
          {
            task: "Add a Language select to the Profile tab.",
            hint: "A `language` state and `Select(language, [\"English\", \"Deutsch\", \"Español\"], on_change=set_language, label=\"Language\")`.",
          },
        ],
        chapters: ["library", "forms"],
      },
      {
        id: "projects",
        title: "Projects table",
        folder: "examples",
        exportName: "Projects",
        summary: "A sortable table, a menu of actions, and a dialog that asks before deleting everything.",
        concepts: ["Component library", "Computed values", "Conditional rendering"],
        notice: [
          "`Table(COLUMNS, projects)` sorts when you click a header.",
          "`Dialog(...) if confirming else None`: the dialog exists only while it is open.",
          "`open_tasks = sum(...)` keeps the badge's total right, even after Delete all.",
          "`Toast(notice, ...) if notice else None` shows a message, and hides it again.",
        ],
        practise: [
          {
            task: "Add a Status column, with a coloured badge for each status.",
            hint: "A `\"status\"` key in each project, and `{\"key\": \"status\", \"label\": \"Status\", \"badge\": {\"Active\": \"green\", \"Paused\": \"amber\"}}` in `COLUMNS`.",
          },
          {
            task: "Make New project add a row.",
            hint: "In `on_select`, when the label is `\"New project\"`, call `set_projects(projects + [{...}])` with a new id.",
          },
        ],
        chapters: ["library", "computed"],
      },
    ],
  },
];

export const allExamples = exampleGroups.flatMap((g) => g.examples);

/** Where the practice projects live: under Learn, as the course's exercises. */
export const practiceHome = "/docs/learn/practice";

export function practiceHref(id: string): string {
  return `${practiceHome}/${id}`;
}

/** The practice projects as pages: the way back to the course, the introduction, then one page each. */
export const examplesPagedToc = [
  { group: "Learn spidder", items: [{ href: "/docs/learn", label: "All chapters" }] },
  { group: "Practice projects", items: [{ href: practiceHome, label: "How to use these" }] },
  ...exampleGroups.map((g) => ({ group: g.group, items: g.examples.map((e) => ({ href: practiceHref(e.id), label: e.title })) })),
];

/** The chapter, 0-based, after which a reader has learned everything a project uses: the last of its chapters. */
export function unlockedAfter(example: Example): number {
  return Math.max(...example.chapters.map(chapterIndex));
}

/** The projects to try at the end of a chapter: those it unlocks. */
export function practiceAfter(slug: ChapterSlug): Example[] {
  return allExamples.filter((e) => unlockedAfter(e) === chapterIndex(slug));
}
