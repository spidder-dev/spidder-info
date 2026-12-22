from spidder import component, state, div, p, button, img, figure, figcaption

PHOTOS = [
    {"src": "/media/dusk.jpg", "alt": "A gradient from deep indigo through violet to pink"},
    {"src": "/media/lagoon.jpg", "alt": "A gradient from pale aqua through teal to dark green"},
    {"src": "/media/no-such-photo.jpg", "alt": "A photo that isn't there"},
]


@component
def PhotoCard():
    shown, set_shown = state(0)
    size, set_size = state(None)
    broken, set_broken = state(False)
    photo = PHOTOS[shown]

    def show(index: int):
        # A new photo: forget what the last one said.
        set_shown(index)
        set_size(None)
        set_broken(False)

    return figure(
        className="flex w-full max-w-sm flex-col gap-3",
        children=[
            div(
                className="relative aspect-[3/2] overflow-hidden rounded-lg bg-zinc-800",
                children=[
                    p("Loading…", className="absolute inset-0 grid place-items-center text-sm text-zinc-500")
                    if size is None and not broken else None,
                    p("This photo couldn't load.", role="alert",
                      className="absolute inset-0 grid place-items-center text-sm text-red-400")
                    if broken else None,
                    img(
                        src=photo["src"],
                        alt=photo["alt"],
                        width=1200,
                        height=800,
                        on_load=set_size,
                        on_error=lambda: set_broken(True),
                        className="size-full object-cover" + (" invisible" if broken else ""),
                    ),
                ],
            ),
            figcaption(
                f"{photo['alt']} · {size['width']} × {size['height']}" if size else photo["alt"],
                className="text-xs text-zinc-400",
            ),
            div(
                className="flex gap-2",
                children=[
                    button(
                        name,
                        on_click=lambda: show(index),
                        aria_pressed="true" if index == shown else "false",
                        className="rounded-lg border px-3 py-1.5 text-xs "
                        + ("border-red-500 text-white" if index == shown else "border-white/15 text-zinc-300 hover:border-white/30"),
                    )
                    for index, name in enumerate(["Dusk", "Lagoon", "A broken link"])
                ],
            ),
        ],
    )
