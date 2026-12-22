from spidder import component, state, div
from spidder.ui import Button, Image

# Sample photos from spidder.in's repository, pinned to one commit.
PHOTOS = "https://cdn.jsdelivr.net/gh/spidder-dev/spidder-info@c210337e883e083f1863066828ab781e01f89fbd/apps/web/public/media"


@component
def ImageDemo():
    # Each Reload makes new Images, so the placeholders show again.
    round, set_round = state(0)

    return div(
        className="flex w-full max-w-2xl flex-col gap-5",
        children=[
            div(
                className="grid gap-4 sm:grid-cols-3",
                children=[
                    div(
                        key=n,
                        className="contents",
                        children=[
                            Image(
                                f"{PHOTOS}/dusk.jpg",
                                alt="A gradient from deep indigo through violet to pink.",
                                srcset=f"{PHOTOS}/dusk-small.jpg 400w, {PHOTOS}/dusk.jpg 1200w",
                                sizes="(min-width: 640px) 220px, 100vw",
                                ratio="photo",
                                caption="Dusk, 3:2",
                            ),
                            Image(
                                f"{PHOTOS}/bloom-small.jpg",
                                alt="A pale yellow glow turning orange, then dark red at the edges.",
                                ratio="square",
                                caption="Bloom, square",
                            ),
                            Image(
                                f"{PHOTOS}/missing.jpg",
                                alt="A photo that isn't there.",
                                ratio="photo",
                                caption="A broken link",
                            ),
                        ],
                    )
                    for n in [round]
                ],
            ),
            Button("Reload", variant="secondary", size="sm", on_click=lambda: set_round(round + 1), className="self-start"),
        ],
    )
