from spidder import article, blockquote, button, component, div, h1, header, p, set_theme, span, theme


@component
def Article():
    dark = theme() == "dark"
    return div(
        header(
            span("Field Notes", className="font-semibold text-zinc-950 dark:text-zinc-50"),
            button(
                "Light" if dark else "Dark",
                on_click=lambda: set_theme("light" if dark else "dark"),
                className="rounded-lg px-3 py-1.5 text-sm text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-50 "
                "dark:text-zinc-300 dark:ring-zinc-700 dark:hover:bg-zinc-800",
            ),
            className="flex items-center justify-between",
        ),
        article(
            h1("Reading after dark", className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"),
            p("4 min read", className="mt-1 text-sm text-zinc-500 dark:text-zinc-400"),
            p(
                "A white page at night is a lamp pointed at your eyes. A dark one is easier to read in a dark room, "
                "and the same page by day is easier to read light.",
                className="mt-4 leading-7 text-zinc-700 dark:text-zinc-300",
            ),
            blockquote(
                "Dark text on white by day, light text on near-black by night.",
                className="mt-4 border-l-2 border-zinc-300 pl-4 text-zinc-600 italic dark:border-zinc-600 dark:text-zinc-400",
            ),
            className="mt-6",
        ),
        className="w-full max-w-md rounded-2xl bg-white p-6 ring-1 ring-zinc-950/[0.07] dark:bg-zinc-900 dark:ring-white/10",
    )
