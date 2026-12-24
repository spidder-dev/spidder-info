from spidder import component, div, p
from spidder.ui import VideoPlayer

# A sample video from spidder.in's repository, pinned to one commit: 20 seconds of a clock whose tone steps up
# every 5 seconds, with captions.
CLIPS = "https://cdn.jsdelivr.net/gh/spidder-dev/spidder-info@c210337e883e083f1863066828ab781e01f89fbd/apps/web/public/media"

CHAPTERS = [
    {"start": 0.0, "title": "A low tone"},
    {"start": 5.0, "title": "One step up"},
    {"start": 10.0, "title": "Another step"},
    {"start": 15.0, "title": "The highest"},
]


@component
def VideoPlayerDemo():
    return div(
        className="flex w-full max-w-2xl flex-col gap-6",
        children=[
            VideoPlayer(
                f"{CLIPS}/clock.mp4",
                poster=f"{CLIPS}/clock.jpg",
                title="A 20-second clock",
                captions=f"{CLIPS}/clock.vtt",
                chapters=CHAPTERS,
            ),
            p("Without chapters or captions:", className="text-sm text-zinc-500 dark:text-zinc-400"),
            VideoPlayer(f"{CLIPS}/clock.mp4", poster=f"{CLIPS}/clock.jpg", title="The clock again", className="max-w-sm"),
        ],
    )
