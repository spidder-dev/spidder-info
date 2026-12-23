from spidder import component, Router, div, nav, a, h1, p


@component
def Home():
    return div(
        h1("Home", className="text-2xl font-semibold"),
        p("This is the first page.", className="mt-2 text-zinc-400"),
    )


@component
def About():
    return div(
        h1("About", className="text-2xl font-semibold"),
        p("This is the second page. Look at the address bar.", className="mt-2 text-zinc-400"),
    )


@component
def App():
    return div(
        nav(
            a("Home", href="/", className="text-red-400 underline"),
            a("About", href="/about", className="text-red-400 underline"),
            className="mb-6 flex gap-4 border-b border-white/10 pb-3 text-sm",
        ),
        Router({"/": Home, "/about": About}),
        className="min-h-screen bg-zinc-950 p-5 text-zinc-100",
    )
