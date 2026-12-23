from urllib.parse import quote, urlencode
from spidder import component, location, navigate, Router, div, nav, a, h1, p, ul, li, span, input

# Tags with the characters that mean something in an address: / & # + % and a space.
TAGS = ["C++", "R&D", "UI/UX", "Q&A #1", "50% off", "Zoë"]


def tag_path(tag):
    # quote() turns each special character into %XX. safe="" encodes "/" too,
    # so "UI/UX" stays one part of the path: /tags/UI%2FUX.
    return "/tags/" + quote(tag, safe="")


@component
def Tags():
    return div(
        h1("Tags", className="text-2xl font-semibold"),
        p("Each link's address holds its tag, encoded with quote().", className="mt-2 text-zinc-400"),
        ul(
            [
                li(
                    a(tag, href=tag_path(tag), className="text-red-400 underline"),
                    span(tag_path(tag), className="font-mono text-xs text-zinc-500"),
                    className="flex justify-between gap-4",
                    key=tag,
                )
                for tag in TAGS
            ],
            className="mt-4 flex flex-col gap-1 text-sm",
        ),
        p("Not encoded, a / splits the tag in two:", className="mt-5 text-sm text-zinc-400"),
        a("UI/UX, as typed", href="/tags/UI/UX", className="text-sm text-red-400 underline"),
    )


@component
def Tag(name: str):
    # The router decodes the param: the page gets the tag back exactly as it was.
    return div(
        h1(name, className="text-2xl font-semibold"),
        p(f"This page was given name={name!r}: {len(name)} characters.", className="mt-2 text-zinc-400"),
        a("All tags", href="/", className="mt-4 inline-block text-red-400 underline"),
    )


@component
def Search():
    # urlencode() builds the query string, so & # + typed in the box stay part of q.
    _, query = location()
    q = query.get("q", "")
    found = [tag for tag in TAGS if q.lower() in tag.lower()]
    return div(
        h1("Search", className="text-2xl font-semibold"),
        input(value=q, on_input=lambda text: navigate("?" + urlencode({"q": text}), replace=True),
              placeholder="Try R&D, C++ or #1",
              className="mt-4 w-full rounded-lg border border-white/15 bg-transparent px-3 py-2"),
        p(f"q = {q!r}", className="mt-3 font-mono text-sm"),
        p(f"{len(found)} of {len(TAGS)}: " + ", ".join(found), className="mt-1 text-sm text-zinc-400"),
    )


@component
def NotFound():
    path, _ = location()
    return div(
        h1("Nothing here", className="text-2xl font-semibold"),
        p(f"No page has the address {path}.", className="mt-2 text-zinc-400"),
    )


@component
def App():
    return div(
        nav(
            a("Tags", href="/", className="text-red-400 underline"),
            a("Search", href="/search", className="text-red-400 underline"),
            className="mb-6 flex gap-4 border-b border-white/10 pb-3 text-sm",
        ),
        Router({"/": Tags, "/tags/<name>": Tag, "/search": Search}, not_found=NotFound),
        className="min-h-screen bg-zinc-950 p-5 text-zinc-100",
    )
