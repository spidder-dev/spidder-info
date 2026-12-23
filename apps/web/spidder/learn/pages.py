from urllib.parse import urlencode
from spidder import component, state, location, navigate, Router, div, nav, a, h1, h2, p, ul, li, button, input, span

# A small team directory. Each person's "next" makes a ring, so a person's page can link to the next one.
PEOPLE = [
    {"id": "ada", "name": "Ada Lovelace", "role": "Mathematician", "next": "grace"},
    {"id": "grace", "name": "Grace Hopper", "role": "Rear admiral", "next": "alan"},
    {"id": "alan", "name": "Alan Turing", "role": "Logician", "next": "katherine"},
    {"id": "katherine", "name": "Katherine Johnson", "role": "Mathematician", "next": "edsger"},
    {"id": "edsger", "name": "Edsger Dijkstra", "role": "Computer scientist", "next": "barbara"},
    {"id": "barbara", "name": "Barbara Liskov", "role": "Computer scientist", "next": "donald"},
    {"id": "donald", "name": "Donald Knuth", "role": "Author", "next": "margaret"},
    {"id": "margaret", "name": "Margaret Hamilton", "role": "Engineer", "next": "dennis"},
    {"id": "dennis", "name": "Dennis Ritchie", "role": "Systems programmer", "next": "frances"},
    {"id": "frances", "name": "Frances Allen", "role": "Compiler pioneer", "next": "john"},
    {"id": "john", "name": "John Backus", "role": "Language designer", "next": "radia"},
    {"id": "radia", "name": "Radia Perlman", "role": "Network engineer", "next": "ada"},
]


def find(id: str):
    found = [person for person in PEOPLE if person["id"] == id]
    return found[0] if found else None


@component
def Home():
    return div(
        h1("The team", className="text-2xl font-semibold"),
        p("Twelve people, one page each. Every link here changes the page without reloading it.",
          className="mt-2 text-zinc-400"),
        a("See everyone", href="/people", className="mt-4 inline-block text-red-400 underline"),
    )


@component
def People():
    return div(
        h1("Everyone", className="text-2xl font-semibold"),
        a("Add someone", href="/people/new", className="mt-2 inline-block text-sm text-red-400 underline"),
        ul(
            [
                li(
                    a(
                        span(person["name"]),
                        span(person["role"], className="text-xs text-zinc-500"),
                        href=f"/people/{person['id']}",
                        className="flex justify-between rounded-lg border border-white/10 px-3 py-3 hover:bg-white/5",
                    ),
                    key=person["id"],
                )
                for person in PEOPLE
            ],
            className="mt-4 flex flex-col gap-1",
        ),
    )


@component
def Person(id: str):
    # Built once for /people/<id>. Moving to another person keeps this page,
    # and this state with it: only what reads `id` is written again.
    waves, set_waves = state(0)
    person = find(id)
    return div(
        h1(person["name"] if person else f"No one called {id}", className="text-2xl font-semibold"),
        p(person["role"] if person else "Check the address.", className="mt-1 text-zinc-400"),
        button(f"Wave ({waves})", on_click=lambda: set_waves(waves + 1),
               className="mt-4 rounded-lg border border-white/15 px-3 py-1.5 text-sm"),
        div(
            a("Next person", href=f"/people/{person['next']}" if person else "/people",
              className="text-red-400 underline"),
            button("Back to everyone", on_click=lambda: navigate("/people"),
                   className="text-zinc-400 underline"),
            className="mt-6 flex gap-4 text-sm",
        ),
    )


@component
def NewPerson():
    # "/people/new" is fixed text, so it wins over "/people/<id>" wherever it is in the table.
    name, set_name = state("")
    return div(
        h1("Add someone", className="text-2xl font-semibold"),
        input(value=name, on_input=lambda text: set_name(text), placeholder="Name",
              className="mt-4 w-full rounded-lg border border-white/15 bg-transparent px-3 py-2"),
        button("Save", on_click=lambda: navigate("/people"),
               className="mt-3 rounded-lg bg-red-600 px-3 py-1.5 text-sm text-white"),
    )


@component
def Search():
    # The search lives in the URL: /search?q=Gr. Typing replaces the visit, so Back skips the keystrokes.
    # urlencode() encodes the text, so an & or # typed in the box stays part of q.
    _, query = location()
    q = query.get("q", "")
    found = [person for person in PEOPLE if q in person["name"]]
    return div(
        h1("Search", className="text-2xl font-semibold"),
        input(value=q, on_input=lambda text: navigate("?" + urlencode({"q": text}), replace=True), placeholder="Type a name",
              className="mt-4 w-full rounded-lg border border-white/15 bg-transparent px-3 py-2"),
        ul(
            [
                li(a(person["name"], href=f"/people/{person['id']}", className="underline"), key=person["id"])
                for person in found
            ],
            className="mt-3 flex flex-col gap-1 text-sm",
        ),
        p(f"{len(found)} of {len(PEOPLE)}", className="mt-2 text-xs text-zinc-500"),
    )


@component
def NotFound():
    path, _ = location()
    return div(
        h1("Nothing here", className="text-2xl font-semibold"),
        p(f"There is no page at {path}.", className="mt-2 text-zinc-400"),
        button("Go home", on_click=lambda: navigate("/"), className="mt-4 text-red-400 underline"),
    )


@component
def NavLink(label: str, to: str):
    # Marks the link to the page shown: "/people" stays marked on "/people/ada" too.
    path, _ = location()
    here = path == to or (to != "/" and path.startswith(to + "/"))
    return a(label, href=to, className="font-semibold text-white" if here else "text-zinc-400")


@component
def App():
    return div(
        nav(
            NavLink("Home", "/"),
            NavLink("People", "/people"),
            NavLink("Search", "/search"),
            a("spidder on GitHub", href="https://github.com/spidder-dev/spidder", target="_blank",
              className="ml-auto text-zinc-500"),
            className="mb-6 flex gap-4 border-b border-white/10 pb-3 text-sm",
        ),
        Router(
            {
                "/": Home,
                "/people": People,
                "/people/<id>": Person,
                "/people/new": NewPerson,
                "/search": Search,
            },
            not_found=NotFound,
        ),
        className="min-h-screen bg-zinc-950 p-5 text-zinc-100",
    )
