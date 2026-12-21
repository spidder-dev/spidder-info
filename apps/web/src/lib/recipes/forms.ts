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
        from: "on_submit=submit,",
        to: "else None,",
        before: 1,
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
      "A sign-in card that talks to a real login route. The button says **Signing in…** while the server checks, a wrong password comes back as a plain sentence, and five wrong tries in a minute get a polite \"wait\". Once the server says yes, the dashboard takes the card's place, and **Sign out** brings it back with the password emptied. The server keeps the session in a cookie that scripts can't read. Try ada@example.com with the password analytical, then take the server down under the preview.",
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

form(on_submit=submit, children=[...])`,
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
        to: "\"Clear search\",",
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
        code: `div(children=[
    div([
        p(team, className="pt-3 text-xs font-semibold uppercase text-zinc-500"),
        ul([Person(person, wanted, key=person["name"]) for person in found if person["team"] == team]),
    ], key=team)
    for team in sorted({person["team"] for person in found})
])`,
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
    related: ["search-in-url", "api-list", "server-table"],
  },
};
