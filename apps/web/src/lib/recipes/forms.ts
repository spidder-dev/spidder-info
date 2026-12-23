/** The written-up recipes of "Forms and input", by id: what each adds to its line in src/lib/cookbook.ts. */
import type { RecipeReady } from "@/lib/cookbook";

export const forms: Record<string, RecipeReady> = {
  "signup-form": {
    exportName: "SignupForm",
    intro:
      "A signup page, the form beside a panel on what you get, that checks as you go without nagging. Each field keeps quiet until you leave it, then says exactly what is wrong. The password shows its rules as a checklist that ticks off while you type. Press **Create account** too early and a summary tells you how many fields are left; fill everything in and you are welcomed by name.",
    uses: [
      { label: "state", href: "/docs/state" },
      { label: "Computed values", href: "/docs/computed" },
      { label: "Forms", href: "/docs/forms" },
      { label: "Events", href: "/docs/events" },
      { label: "TextField", href: "/components/text-field" },
      { label: "Checkbox", href: "/components/checkbox" },
      { label: "Alert", href: "/components/alert" },
      { label: "Avatar", href: "/components/avatar" },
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
        from: "\"Check your details\",",
        to: "else None,",
        before: 2,
        text: "The button is never disabled: a disabled button can't tell anyone, least of all a screen reader user, why it won't work. Pressing it marks the form as tried, which shows every error, and the `Alert` (with `role=\"alert\"`, so it is read out) counts what is left. With nothing left, `done` turns true and the form becomes the welcome.",
      },
      {
        title: "One view or the other",
        from: "Welcome(name, email, on_restart=restart)",
        to: "else div(",
        text: "A component returns its view once, at the end, so the choice between two views goes in it, as a conditional expression: spidder swaps the welcome in for the form when `done` changes, and back again on **Start over**. The dark panel beside them stays put.",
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
  "login-form": {
    exportName: "Login",
    server: true,
    intro:
      "A sign-in card that talks to a real login route. The button says **Signing in…** while the server checks, a wrong password comes back as a plain sentence, and five wrong tries in a minute get a polite \"wait\". Once the server says yes, the dashboard takes the card's place, and **Sign out** brings it back with the password emptied. The server keeps the session in a cookie that scripts can't read. Try ada@example.com with the password analytical, or press **Use demo account** under the card to fill them in, then take the server down under the preview.",
    uses: [
      { label: "post", href: "/docs/sending" },
      { label: "Forms", href: "/docs/forms" },
      { label: "Conditionals", href: "/docs/conditionals" },
      { label: "focus()", href: "/docs/learn/accessibility" },
      { label: "TextField", href: "/components/text-field" },
      { label: "Checkbox", href: "/components/checkbox" },
      { label: "Alert", href: "/components/alert" },
      { label: "Avatar", href: "/components/avatar" },
    ],
    frameHeight: 660,
    keyLines: [
      {
        title: "One post, and a check before it goes",
        from: "send, signing_in, error = post(",
        to: "send({\"email\"",
        text: "`post` gives a function that sends, whether a request is out, and the error if one failed. `submit` marks the form as tried, which shows any field errors, and sends only when both fields are filled in, so the server never sees an empty form.",
      },
      {
        title: "The button says what is happening",
        from: "Alert(\"Couldn't sign you in\"",
        to: "Button(\"Signing in…\"",
        text: "While the request is out, the button reads **Signing in…** and shows a spinner, and pressing it again sends nothing more. The last try's error hides while the next try is out, so it doesn't sit there while the server checks again.",
      },
      {
        title: "A status, in words",
        from: "def problem(error: str) -> str:",
        to: "return f\"Couldn't reach the server",
        text: "A failed request's error starts with its status, such as `401 Unauthorized`, and goes on with what the server said, if it said something short. Turn the statuses you expect into sentences: 401 is a wrong email or password, 429 is too many tries. Anything else is the network or the server, and says so.",
      },
      {
        title: "Signed in, and signed out",
        from: "def signed_in(answer):",
        to: "focus(f\"{ids}-password\")",
        text: "The server's answer is the account, so it goes straight into state, and the password is emptied: it has done its job. `focus()` moves the keyboard to the dashboard's heading, so a screen reader announces it, and back to the password field on the way out.",
      },
      {
        title: "One view or the other",
        from: "Dashboard(account, heading=",
        to: "else div(",
        text: "`account` is `None` until the server says yes, so the view is the sign-in form or the dashboard by it. Each keeps its own state: the dashboard's sign-out request lives and goes with it.",
      },
    ],
    variations: [
      {
        title: "Keep me signed in",
        text: "Send one more field, and let the server make the cookie outlive the browser only when asked.",
        code: `remember, set_remember = state(False)

Checkbox(remember, on_change=set_remember, label="Keep me signed in"),
send({"email": email.strip(), "password": password, "remember": remember})

# server.py
response.set_cookie("session", token, httponly=True, samesite="lax",
                    max_age=30 * 24 * 3600 if credentials.remember else None)`,
      },
      {
        title: "Stay signed in across reloads",
        text: "Ask the server who is signed in as the page opens, and ask again after signing in or out. Have `/api/me` answer `{\"account\": None}` rather than 401, so the answer is always the server's latest.",
        code: `me, checking, me_error, recheck = fetch("/api/me")
account = me["account"] if me else None

send, signing_in, error = post("/api/login", then=lambda answer: recheck())

return (
    p("Loading…") if me is None
    else Dashboard(account, ...) if account
    else Card(...)
)`,
      },
      {
        title: "A token instead of a cookie",
        text: "For an API on another domain, have the login answer with a token and send it as a header. Keep it in state, in memory, rather than in local storage, where any script on the page could read it later.",
        code: `token, set_token = state("")

tasks, loading_tasks, tasks_error = fetch(
    "/api/tasks" if token else None,
    headers={"Authorization": f"Bearer {token}"},
)`,
      },
    ],
    pitfalls: [
      {
        title: "Calling send in on_submit",
        text: "`on_submit=send({...})` calls `send` while the form is being built, not when it is submitted. Give `on_submit` a function: a `def` such as `submit`, or a lambda.",
        mistake: "submit_called",
        fix: `def submit():
    send({"email": email, "password": password})

form(..., on_submit=submit)`,
      },
      {
        title: "Sending the fields one by one",
        text: "`send` takes one argument, the body, which goes to the server as JSON. Put the fields in a dict.",
        mistake: "send_two_args",
        fix: `send({"email": email, "password": password})`,
      },
      {
        title: "Saying which part was wrong",
        text: "\"No account with that email\" tells anyone who asks which emails have accounts. The server here gives the same 401 for an unknown email and a wrong password, and the form says \"don't match\" for both.",
      },
      {
        title: "Keeping the session where scripts can read it",
        text: "A session in local storage is readable by every script on the page, including one slipped in by a bad dependency. The server here sets an httpOnly cookie, which the browser sends by itself and no script can read.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "Email, Password, Show password, then Sign in" },
      { keys: ["Space"], action: "Show or hide the password" },
      { keys: ["Enter"], action: "Sign in, from either field" },
    ],
    related: ["signup-form", "login-gate", "crud"],
  },
  "search-as-you-type": {
    exportName: "PeopleSearch",
    intro:
      "A team directory that narrows with every key. It matches names and roles, ignoring case, and marks the match in each row. A count under the list says how many are left, and screen readers hear it without leaving the box. When no one matches, the list says so and offers a way back. **Escape** or **Clear** empties the search and leaves the cursor in the box.",
    uses: [
      { label: "state", href: "/docs/state" },
      { label: "Computed values", href: "/docs/computed" },
      { label: "Lists and keys", href: "/docs/lists" },
      { label: "Events", href: "/docs/events" },
      { label: "focus()", href: "/docs/learn/accessibility" },
      { label: "Icon", href: "/components/icon" },
      { label: "Avatar", href: "/components/avatar" },
    ],
    frameHeight: 640,
    keyLines: [
      {
        title: "The list is worked out from the query",
        from: "wanted = query.strip()",
        to: "found = [",
        text: "There is no search step and no list in state: `found` is computed from `query`, so it is right after every key. `strip()` drops the spaces a paste brings along, which would otherwise match no one.",
      },
      {
        title: "A search box",
        from: "input(",
        to: "spellcheck=\"false\",",
        text: "`type=\"search\"` tells the browser and screen readers what the box is for. `on_input=set_query` hands each new value straight to the setter. `on_keydown` gives the key's name, so Escape can clear. Autocomplete and spellcheck are off: past searches and red underlines get in the way here.",
      },
      {
        title: "Clearing leaves you in the box",
        from: "def clear():",
        to: "focus(box)",
        text: "The two **Clear** buttons are clicked, so focus would stay on them, and the one in the box goes as it empties. `focus(box)` puts the cursor back in the search, ready for the next try.",
      },
      {
        title: "Marking the match",
        from: "def Highlight(text: str, query: str):",
        to: "span(text[end:])",
        text: "A small component cuts the text in three: before the match, the match in a `mark`, and after it. `mark` is the HTML element made for this. Each row's `Highlight` updates as the query changes, and rows that stay in the list are kept rather than built again, because each is keyed by name.",
      },
      {
        title: "A count that is read out",
        from: "# Read out when it changes",
        to: "p(f\"{len(found)} of {len(PEOPLE)} people\" if wanted",
        text: "`aria_live=\"polite\"` makes screen readers read this line when it changes, after what they are saying, so someone typing hears \"2 of 10 people\" without leaving the box.",
      },
      {
        title: "No results, with a way back",
        from: "else div(",
        to: "className=\"flex h-full flex-col items-center justify-center gap-2 px-6 text-center\",",
        text: "An empty list says nothing; this says what was searched for, suggests what to try, and offers to start again.",
      },
    ],
    variations: [
      {
        title: "Search on the server",
        text: "For thousands of records, or records the browser shouldn't hold, put the query in a `fetch` URL. It loads again when the query changes, and a slow answer to an old query never replaces a newer one. `quote` makes the query safe in a URL.",
        code: `from urllib.parse import quote

answer, loading, error = fetch(f"/api/people?q={quote(wanted)}" if len(wanted) >= 2 else None)
found = PEOPLE if len(wanted) < 2 else answer or []`,
      },
      {
        title: "Match every word",
        text: "\"eng lead\" finds Ada: each word has to appear somewhere in the name or the role, in any order.",
        code: `words = wanted.lower().split()
found = [
    person for person in PEOPLE
    if all(word in f"{person['name']} {person['role']}".lower() for word in words)
]`,
      },
      {
        title: "Group by team",
        text: "A heading for each team that still has someone in it, in alphabetical order.",
        code: `div(
    [
        div([
            p(team, className="pt-3 text-xs font-semibold uppercase text-zinc-500"),
            ul([Person(person, wanted, key=person["name"]) for person in found if person["team"] == team]),
        ], key=team)
        for team in sorted({person["team"] for person in found})
    ],
)`,
      },
    ],
    pitfalls: [
      {
        title: "Calling the setter in on_input",
        text: "`on_input=set_query(query)` calls the setter once, as the page is built, and hands `on_input` what it returns. Pass the setter itself: the event gives it the new value.",
        mistake: "setter_called",
        fix: `input(type="search", value=query, on_input=set_query)`,
      },
      {
        title: "Sorting the list in place",
        text: "`PEOPLE.sort()` would change the list every time the component works out its view, and the list belongs to the whole module. The compiler refuses it. `sorted(PEOPLE)` gives a sorted copy and leaves the original alone.",
        mistake: "sort_in_place",
        fix: `ul([li(name, key=name) for name in sorted(PEOPLE) if query.lower() in name.lower()])`,
      },
      {
        title: "Two clear buttons",
        text: "Chrome and Safari draw their own clear button inside a search box, and it would sit beside this one. The box hides it with `[&::-webkit-search-cancel-button]:appearance-none`.",
      },
      {
        title: "Filtering the whole list on the client",
        text: "Filtering here runs on every key, over every person. That is right for a list the page already has, like this one. Records the user shouldn't see, or too many to send, belong behind a search on the server.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "Into the search box, then to Clear while it has text" },
      { keys: ["Escape"], action: "Empty the search" },
    ],
    related: ["search-in-url", "long-list", "api-list", "server-table"],
  },
  wizard: {
    exportName: "NewWorkspace",
    intro:
      "Setting up a workspace in three steps: name it and say how big the team is, pick a plan, then check every answer before creating it. **Next** checks only the step you are on, and moves the keyboard to the first field that needs fixing. **Back** finds everything as you left it, because the answers live in the component around the steps, not in the steps. The review sends you back to any step with **Edit**, and one rule reads two steps at once: Starter is for up to 5 people, so a bigger team can't pick it.",
    uses: [
      { label: "state", href: "/docs/state" },
      { label: "Conditionals", href: "/docs/conditionals" },
      { label: "Forms", href: "/docs/forms" },
      { label: "focus()", href: "/docs/learn/accessibility" },
      { label: "TextField", href: "/components/text-field" },
      { label: "Select", href: "/components/select" },
      { label: "RadioGroup", href: "/components/radio-group" },
      { label: "Alert", href: "/components/alert" },
    ],
    frameHeight: 860,
    keyLines: [
      {
        title: "Every answer lives above the steps",
        from: "step, set_step = state(0)",
        to: "done, set_done = state(False)",
        text: "The step shown is one state among the answers. Each step's fields leave the page when you move on, but what they held is here, in the component that stays, so Back and Edit find it as it was. `tried` remembers the steps where Next was pressed too early, which is when their errors start to show.",
      },
      {
        title: "Each step checks its own fields",
        from: "url = address if edited else slug(name)",
        to: "shown = errors[step] if step in tried else {}",
        text: "One dict of errors a step, worked out again whenever an answer changes. `shown` is the current step's, once you have tried to leave it. The web address follows the name until you type one of your own: `edited` turns true and the slug stops being made for you.",
      },
      {
        title: "Next: check, then move on",
        from: "def next_step():",
        to: "go(step + 1)",
        text: "If the step has something to fix, Next marks it as tried, which shows its errors, and puts the cursor in the first field at fault. Every field has an id made from `unique_id`, so `focus` can find it. Otherwise it moves on, or on the last step creates the workspace.",
      },
      {
        title: "Moving between steps moves the focus",
        from: "def go(to):",
        to: "focus(f\"{ids}-heading\")",
        text: "Next, Back and Edit all go through `go`. It changes the step and puts the keyboard focus on the step's heading, so a screen reader announces where you are, and the next Tab starts at the top of the new step instead of at the button you pressed.",
      },
      {
        title: "One step's fields at a time",
        from: "# One step's fields at a time.",
        to: "if step == 0",
        text: "The three steps are branches of one conditional expression. Only the branch that matches `step` is on the page; when it changes, spidder swaps that part and leaves the header, the progress line and the buttons alone.",
      },
      {
        title: "A rule that reads two steps",
        from: "def plan_error",
        to: "return \"\"",
        text: "The plan is checked against the team size from step one. It is a plain function of two answers, so it is checked whichever step changes them: pick Starter, go back, make the team bigger, and the plan step is at fault again.",
      },
      {
        title: "The review goes back to the step",
        from: "Row(\"Workspace name\"",
        to: "Row(\"Price\"",
        text: "Each answer is shown with the step it was given on. **Edit** calls `go` with that step, and the answer is there to change, because it never left state.",
      },
    ],
    variations: [
      {
        title: "Go back by clicking a finished step",
        text: "Make each finished step in the progress line a button that goes back to it. Steps ahead stay text: they haven't been checked yet.",
        code: `@component
def Steps(current: int, on_pick):
    return ol(
        [
            li(
                button(title, type="button", on_click=lambda: on_pick(i),
                       className="text-sm text-zinc-500 hover:text-zinc-950 hover:underline")
                if i < current
                else span(title, className="text-sm text-zinc-500"),
                key=title,
            )
            for i, title in enumerate(STEPS)
        ],
    )

# In NewWorkspace:
Steps(step, on_pick=go)`,
      },
      {
        title: "Save a draft at every step",
        text: "Send the answers each time the step changes, so a closed tab doesn't lose them. Load the draft with `fetch` as the page opens to pick up where they left off.",
        code: `save, saving, save_error = put("/api/workspace-draft")

def go(to):
    save({"name": name, "address": url, "size": size, "plan": plan, "yearly": yearly, "step": to})
    set_step(to)
    focus(f"{ids}-heading")`,
      },
      {
        title: "Keep the step in the address",
        text: "With the step in the URL, the browser's Back button goes back a step too, and a reload stays on it. The answers still live in state, so a reload on step 3 should send you to step 1 if they are empty.",
        code: `_, query = location()
step = int(query["step"]) - 1 if query.get("step") in ["1", "2", "3"] else 0

def go(to):
    navigate(f"?step={to + 1}")
    focus(f"{ids}-heading")`,
      },
    ],
    pitfalls: [
      {
        title: "Keeping a step's fields in a variable",
        text: "`fields = TextField(...) if step == 0 else ...` looks like a tidy way to pick the step, but a component's elements can't be kept in a variable: spidder needs to see where each one goes, so it can swap it in place. Write the choice where it is shown.",
        mistake: "step_in_a_variable",
        fix: `div(
    TextField(name, on_input=set_name, label="Workspace name") if step == 0 else p("Pick a plan"),
    Button("Next", on_click=lambda: set_step(step + 1)),
)`,
      },
      {
        title: "Calling go in on_click",
        text: "`on_click=go(step - 1)` calls `go` while the page is being built, not when Back is pressed. Wrap it in a lambda.",
        mistake: "back_called",
        fix: `Button("Back", on_click=lambda: go(step - 1), variant="ghost")`,
      },
      {
        title: "State inside each step",
        text: "If each step is a component with its own `state`, Back builds that step again, and its state starts again empty. Keep the answers in the component that stays on the page and pass them down, as this one does.",
      },
      {
        title: "Checking every step at once",
        text: "Showing step 3's errors while someone is on step 1 tells them about fields they haven't seen. Check the step they are leaving, and run every check once more before creating, in case an earlier answer changed.",
      },
    ],
    keyboard: [
      { keys: ["Enter"], action: "Next, or Create on the last step, from any field" },
      { keys: ["Tab"], action: "Through the step's fields, then Back and Next" },
      { keys: ["↑", "↓"], action: "Between the plans" },
    ],
    related: ["signup-form", "unsaved-changes", "search-in-url"],
  },
  "search-in-url": {
    exportName: "App",
    router: true,
    intro:
      "An issue list whose search, state, label and order live in the address, not in state: `/?q=export&state=all`. Share the link and the other person sees the same list; reload and nothing is lost; press Back and the last filter is undone. Typing replaces the address as you go, so Back doesn't step through it a letter at a time, and a setting left at its default stays out of the address. Type in the search, pick a label, then use the address bar above the preview: go Back, or type `/?state=closed` and press Enter.",
    uses: [
      { label: "location()", href: "/docs/pages#url" },
      { label: "navigate", href: "/docs/pages" },
      { label: "Router", href: "/docs/learn/pages" },
      { label: "urlencode", href: "/docs/pages#url" },
      { label: "Computed values", href: "/docs/computed" },
      { label: "Select", href: "/components/select" },
      { label: "Badge", href: "/components/badge" },
    ],
    frameHeight: 640,
    keyLines: [
      {
        title: "The page is worked out from the address",
        from: "_, query = location()",
        to: "filtered = settings !=",
        text: "`location()` gives the query string as a dict, and it changes whenever the address does: a link, `navigate`, Back or Forward. Everything below it follows, so there is no state to keep in step with the address and no step that could forget to.",
      },
      {
        title: "Read what the address asks for",
        from: "def read(query: dict) -> dict:",
        to: "\"sort\": query.get(\"sort\")",
        text: "An address is typed by people and copied between them, so anything in it can be wrong. Each setting is checked against what it may be, and anything else falls back to its default: `?state=maybe` shows the open issues, as a plain `/` does.",
      },
      {
        title: "Write an address with one thing changed",
        from: "def address(settings",
        to: "return \"/?\" + urlencode(kept)",
        text: "Every control makes its address the same way: the settings as they are, one of them changed, the defaults dropped so the link stays short, and `urlencode` to make the text safe. A search for `R&D` becomes `q=R%26D`, so its `&` doesn't start a new setting.",
      },
      {
        title: "Typing replaces; filters add a visit",
        from: "value=query.get(\"q\", \"\"),",
        to: "replace=True),",
        text: "The box shows what the address says, and typing changes the address. `replace=True` swaps the current entry in the history, so typing \"export\" is one step back, not six. The label and order controls leave it out, so Back undoes each of them.",
      },
      {
        title: "Links for the tabs",
        from: "# Plain links:",
        to: "href=address(settings, \"state\", state),",
        text: "Open, Closed and All are plain links to addresses. spidder changes the page without reloading it, and a link still does what links do: open in a new tab, be copied, be read as a link by a screen reader. The tab you are on has `aria-current=\"page\"`.",
      },
      {
        title: "One page, in a Router",
        from: "def App():",
        to: "Router({\"/\": Issues}",
        text: "`location()` and `navigate()` work in any component. This recipe has a Router with one page so the preview can show its address, and so an address with another path gets a page that says so.",
      },
    ],
    variations: [
      {
        title: "A page number in the address",
        text: "Add the page to the defaults and to `read`, show a slice of the list, and link to the next page. Have `address` set the page back to 1 when any other setting changes, or a new search can open on an empty page 4.",
        code: `DEFAULTS = {"q": "", "state": "open", "label": "all", "sort": "newest", "page": "1"}

# In read():
"page": query.get("page") if query.get("page", "").isdigit() else "1",

# In Issues:
page = int(settings["page"])
shown = found[(page - 1) * 10:page * 10]

a("Next page", href=address(settings, "page", str(page + 1))) if page * 10 < len(found) else None,`,
      },
      {
        title: "Let the server search",
        text: "For more issues than a page should hold, send the same settings to the server. A new address fetches again by itself, and a slow old answer never overwrites a newer one.",
        code: `found, loading, error = fetch("/api/issues?" + urlencode(settings))`,
      },
      {
        title: "Without a Router",
        text: "An app with no pages can keep its search in the address too: `navigate(\"?q=...\")` changes the query of the page it is on.",
        code: `@component
def Search():
    _, query = location()
    return input(type="search", value=query.get("q", ""), aria_label="Search",
                 on_input=lambda text: navigate("?" + urlencode({"q": text}), replace=True))`,
      },
    ],
    pitfalls: [
      {
        title: "Correcting the address in the body",
        text: "Sending a bad address to `/` with `navigate` as the page is worked out would change the address while it is being read. The compiler refuses it. Read it leniently instead, as `read` does, and let the next link or search write a clean one.",
        mistake: "navigate_in_body",
        fix: `state = query.get("state") if query.get("state") in STATES else "open"`,
      },
      {
        title: "Building the address by hand",
        text: "`f\"/?q={text}\"` works until someone searches for `R&D`, `C#` or `1+1`: the `&` starts a new setting, the `#` ends the address, and the `+` becomes a space. `urlencode` writes each so it comes back as typed.",
      },
      {
        title: "Keeping the search in state too",
        text: "A `state` for the search beside the address gives two answers to \"what is the search?\", and Back changes only one of them. Read the address; write the address.",
      },
      {
        title: "Adding a visit for every key",
        text: "Without `replace=True`, each letter typed is a page in the history, and Back has to be pressed once per letter. Replace while typing; add a visit for choices people make on purpose.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "To the search, the label, the order, then the tabs" },
      { keys: ["Enter"], action: "Open the tab or link that has focus" },
      { keys: ["Alt", "←"], action: "Back: undo the last filter (⌘ [ on a Mac)" },
    ],
    related: ["search-as-you-type", "server-table", "pages-with-menu"],
  },
  "dependent-dropdowns": {
    exportName: "ShipTo",
    intro:
      "A checkout's shipping step. Pick a country and the city list changes to that country's cities; until then, the city is greyed out. Pick another country and the city empties, so a city from the old country can't stay chosen. Once both are picked, a card says when the parcel arrives and what shipping costs, and the total follows. **Continue to payment** too early says which choice is missing and puts the keyboard on it.",
    uses: [
      { label: "state", href: "/docs/state" },
      { label: "Computed values", href: "/docs/computed" },
      { label: "Events", href: "/docs/events" },
      { label: "Lists and keys", href: "/docs/lists" },
      { label: "focus()", href: "/docs/learn/accessibility" },
      { label: "Icon", href: "/components/icon" },
      { label: "Button", href: "/components/button" },
    ],
    frameHeight: 560,
    keyLines: [
      {
        title: "The cities come from the country",
        from: "cities = [place[\"name\"]",
        to: "place = found[0] if found else None",
        text: "The city list isn't state: it is worked out from `country`, so it is always that country's. The chosen city is looked up in it too, which means a city from another country can never count as picked, even for a moment.",
      },
      {
        title: "A new country empties the city",
        from: "def pick_country(picked):",
        to: "set_confirmed(False)",
        text: "The reset happens where the change happens: in the handler for the country. Both setters run in the same handler, so the page updates once, with the new country's cities and an empty choice asking for one of them.",
      },
      {
        title: "A first choice that asks",
        from: "# The empty choice",
        to: "+ [option(choice",
        text: "`\"\"` means nothing is picked, and the first option has that value, so the box says \"Choose a city\" rather than quietly showing the first city as if it had been chosen. It is disabled once there are cities, so it can't be picked again.",
      },
      {
        title: "The city waits for a country",
        from: "\"City\", city, cities",
        to: "disabled=not country,",
        text: "A disabled box with a grey label says \"not yet\" more plainly than an empty list does. It turns on as soon as a country is picked, because `disabled` reads `country`.",
      },
      {
        title: "Continue says what is missing",
        from: "def submit():",
        to: "set_confirmed(True)",
        text: "The button is never disabled. Pressed too early, it marks the form as tried, which shows the error under the box at fault, and moves the keyboard there with `focus`.",
      },
      {
        title: "The total follows the pick",
        from: "Line(\"Subtotal\"",
        to: "Line(\"Total\"",
        text: "Shipping and the total read `place`, so they change with each pick, and say \"Pick a city\" while there is none.",
      },
    ],
    variations: [
      {
        title: "A third level",
        text: "Each level empties every level below it. A pickup point waits for a city, as the city waits for a country.",
        code: `STORES = {"Lyon": ["Part-Dieu", "Confluence"], "Paris": ["Châtelet", "La Défense", "Montparnasse"]}

store, set_store = state("")
stores = STORES.get(city, [])

def pick_country(picked):
    set_country(picked)
    set_city("")
    set_store("")

def pick_city(picked):
    set_city(picked)
    set_store("")

Dropdown("Pickup point", store, stores, "Choose a store", on_change=set_store,
         field=f"{ids}-store", disabled=not city),`,
      },
      {
        title: "Start with a country picked",
        text: "When most orders go to one country, start with it, and use `Select` from spidder.ui: there is always a value, so it needs no empty choice.",
        code: `country, set_country = state("France")

Select(country, list(CITIES), on_change=pick_country, label="Country")`,
      },
      {
        title: "Cities from a server",
        text: "For a long list, fetch the cities of the country picked. A URL of `None` fetches nothing, so there is no request until a country is chosen, and a new country fetches again by itself.",
        code: `from urllib.parse import quote

answer, loading, error = fetch(f"/api/cities?country={quote(country)}" if country else None)
cities = [place["name"] for place in answer] if answer else []

Dropdown("City", city, cities, "Loading cities…" if loading else "Choose a city",
         on_change=pick_city, field=f"{ids}-city", disabled=not cities),`,
      },
    ],
    pitfalls: [
      {
        title: "Emptying the city in the body",
        text: "\"If the city isn't in this country, empty it\" sounds like a rule for the body, but the body works out values, again whenever what they read changes: it doesn't change state. The compiler refuses it. Empty the city in the handler that changes the country.",
        mistake: "reset_in_body",
        fix: `def pick_country(picked):
    set_country(picked)
    set_city("")`,
      },
      {
        title: "Two setters in one lambda",
        text: "`lambda picked: set_country(picked) and set_city(\"\")` would never empty the city in Python: a setter returns `None`, so `and` stops there. The compiler asks for a `def` instead, which can run as many lines as it needs.",
        mistake: "two_setters_in_a_lambda",
        fix: `def pick_country(picked):
    set_country(picked)
    set_city("")

select(value=country, on_change=pick_country, ...)`,
      },
      {
        title: "A first choice that can't be shown",
        text: "A select whose only option is disabled shows nothing at all, so before a country is picked, the empty choice is left enabled: it is the only one there is. Once there are cities, it is disabled.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "Country, then City once it is on, then Continue" },
      { keys: ["↑", "↓"], action: "Through the choices of the box that has focus" },
      { keys: ["Enter"], action: "Continue to payment" },
    ],
    related: ["wizard", "cart-totals", "signup-form"],
  },
  "add-remove-rows": {
    exportName: "Invoice",
    intro:
      "An invoice you edit a line at a time. Each line's amount, the subtotal, the tax and the amount due follow every key you press. **Add line** puts a new line at the bottom with the cursor already in it; the bin removes a line, and the others keep what you typed in them. A half-typed number counts as nothing until it is a number, and **Send invoice** checks that every line says what it is for. On a phone each line takes two rows.",
    uses: [
      { label: "state", href: "/docs/state" },
      { label: "Lists and keys", href: "/docs/lists" },
      { label: "Computed values", href: "/docs/computed" },
      { label: "Callback props", href: "/docs/callbacks" },
      { label: "focus()", href: "/docs/learn/accessibility" },
      { label: "Badge", href: "/components/badge" },
      { label: "Icon", href: "/components/icon" },
    ],
    frameHeight: 620,
    keyLines: [
      {
        title: "Lines are a list in state, each with an id",
        from: "lines, set_lines = state(FIRST_LINES)",
        to: "next_id, set_next_id",
        text: "Each line is a dict with an `id` that never changes and is never given to another line: `next_id` only goes up. The boxes hold text, as typed, and the numbers are worked out from it.",
      },
      {
        title: "Totals are worked out, never stored",
        from: "subtotal = sum(",
        to: "blank = [",
        text: "Nothing sets a total. `subtotal`, `tax` and `blank` (the lines with no description) are worked out from `lines`, so they change with every key pressed in any box, and can never disagree with the lines.",
      },
      {
        title: "A number from a box",
        from: "def number(text: str)",
        to: "return 0.0",
        text: "While someone types \"19.\" or clears a box, the text isn't a number yet. `float` raises `ValueError` for it, as in Python, and the line counts as 0 until it is. The text in the box is left alone, so nothing jumps while they type.",
      },
      {
        title: "Changing one box of one line",
        from: "def change(line_id, field, text):",
        to: "set_lines([{**line",
        text: "Every box calls `change` with its line's id, which box it is, and the text. The setter gets a new list in which that one line is a new dict, `{**line, field: text}`; the others are the same dicts as before, so their rows aren't touched.",
      },
      {
        title: "Adding puts the cursor in the new line",
        from: "def add():",
        to: "focus(f\"{ids}-item-{new}\")",
        text: "The new line takes `next_id`, and the counter moves on. `focus` waits until the page shows the new line, then puts the cursor in its description. Removing a line moves focus to **Add line**, since the bin that was pressed is gone.",
      },
      {
        title: "A key per line",
        from: "Line(line, n + 1,",
        to: "Line(line, n + 1,",
        text: "`key=line[\"id\"]` ties each row on the page to its line. Remove line 2 and spidder takes away line 2's row; the rows below stay where they are, cursor and all. Each row is numbered by position, for the labels a screen reader reads: \"Line 2, quantity\".",
      },
    ],
    variations: [
      {
        title: "Duplicate a line",
        text: "Copy the line with a new id, right after it.",
        code: `def duplicate(line_id):
    new = next_id
    copies = []
    for line in lines:
        copies.append(line)
        if line["id"] == line_id:
            copies.append({**line, "id": new})
    set_lines(copies)
    set_next_id(new + 1)`,
      },
      {
        title: "Move a line up",
        text: "Slice the list around the line and swap it with the one above. The keys move the rows; nothing is built again.",
        code: `def move_up(line_id):
    i = [line["id"] for line in lines].index(line_id)
    if i > 0:
        set_lines(lines[:i - 1] + [lines[i], lines[i - 1]] + lines[i + 1:])`,
      },
      {
        title: "Send it to your server",
        text: "Turn the text into numbers once, when sending, and let the server work the totals out again: never trust a total a browser sends.",
        code: `send_invoice, sending, send_error = post("/api/invoices/42/send", then=lambda answer: set_sent(True))

def send():
    set_tried(True)
    if not blank:
        send_invoice({"lines": [
            {"item": line["item"].strip(), "qty": number(line["qty"]), "price": number(line["price"])}
            for line in lines
        ]})`,
      },
    ],
    pitfalls: [
      {
        title: "Changing the line in place",
        text: "`line[field] = text` changes the dict that state already holds, so nothing on the page hears about it, and giving the setter the same list changes nothing either. The compiler refuses it. Make a new dict for the line and a new list around it.",
        mistake: "change_in_place",
        fix: `set_lines([{**line, field: text} if line["id"] == line_id else line for line in lines])`,
      },
      {
        title: "Keys from the position",
        text: "With `key=n`, removing line 2 doesn't remove line 2's row: the rows are matched by position, so the row that was line 2 is given line 3, and the last row goes. The cursor, if it was in line 3, is lost with it. Key each row by something that belongs to its line.",
      },
      {
        title: "An id from the length",
        text: "`len(lines) + 1` gives a new line the id of one still there, as soon as a line in the middle has been removed: two rows with one key. Keep a counter that only goes up.",
      },
      {
        title: "Enter that sends",
        text: "In a form, Enter in any box submits it. For an invoice, that sends it from the middle of a price. This one isn't a form, and sends only from its button.",
      },
    ],
    keyboard: [
      { keys: ["Tab"], action: "Through each line's boxes and its bin, then Add line" },
      { keys: ["Shift", "Tab"], action: "Back a box" },
      { keys: ["Enter"], action: "Press the button that has focus: Add line, a bin, or Send" },
    ],
    related: ["cart-totals", "bulk-actions", "crud"],
  },
};
