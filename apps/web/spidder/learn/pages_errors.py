from spidder import component, Router, div, nav, a, h1, p


@component
def Home():
    return div(
        h1("Pick a number", className="text-2xl font-semibold"),
        p("Or type one in the address: /square/7", className="mt-2 text-zinc-400"),
    )


@component
def Square(n: str):
    # int() raises for text that isn't a whole number, as it does in Python.
    number = int(n)
    return div(
        h1(f"{number} squared is {number * number}", className="text-2xl font-semibold"),
        p(f"This page was given n={n!r} by the address.", className="mt-2 text-zinc-400"),
    )


@component
def Oops(message: str):
    # The Router shows this in place of a page that raised, given the error as text.
    return div(
        h1("Something went wrong", className="text-2xl font-semibold text-red-400"),
        p(message, className="mt-3 rounded bg-white/5 p-3 font-mono text-sm"),
        a("Back to the start", href="/", className="mt-4 inline-block text-red-400 underline"),
    )


@component
def NotFound():
    return div(
        h1("Nothing here", className="text-2xl font-semibold"),
        p("No page has this address.", className="mt-2 text-zinc-400"),
    )


@component
def App():
    return div(
        nav(
            a("Home", href="/", className="text-red-400 underline"),
            a("4", href="/square/4", className="text-red-400 underline"),
            a("12", href="/square/12", className="text-red-400 underline"),
            a("ten", href="/square/ten", className="text-red-400 underline"),
            className="mb-6 flex gap-4 border-b border-white/10 pb-3 text-sm",
        ),
        Router({"/": Home, "/square/<n>": Square}, not_found=NotFound, error=Oops),
        className="min-h-screen bg-zinc-950 p-5 text-zinc-100",
    )
