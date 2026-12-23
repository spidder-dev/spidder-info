from spidder import component, Router, div, nav, a, h1, p


@component
def Home():
    return div(
        h1("Pick a name", className="text-2xl font-semibold"),
        p("Or type one in the address: /hello/your-name", className="mt-2 text-zinc-400"),
    )


@component
def Hello(name: str):
    # `name` comes from the address: /hello/Ada gives name="Ada".
    return div(
        h1(f"Hello, {name}!", className="text-2xl font-semibold"),
        p(f"This page was given name={name!r} by the address.", className="mt-2 text-zinc-400"),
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
            a("Ada", href="/hello/Ada", className="text-red-400 underline"),
            a("Grace", href="/hello/Grace", className="text-red-400 underline"),
            a("Alan", href="/hello/Alan", className="text-red-400 underline"),
            className="mb-6 flex gap-4 border-b border-white/10 pb-3 text-sm",
        ),
        Router({"/": Home, "/hello/<name>": Hello}, not_found=NotFound),
        className="min-h-screen bg-zinc-950 p-5 text-zinc-100",
    )
