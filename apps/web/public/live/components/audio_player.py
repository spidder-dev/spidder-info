from spidder import component, state, div, p
from spidder.ui import AudioPlayer

# Sample sounds from spidder.in's repository, pinned to one commit.
SOUNDS = "https://cdn.jsdelivr.net/gh/spidder-dev/spidder-info@c210337e883e083f1863066828ab781e01f89fbd/apps/web/public/media"

TRACKS = [
    {"id": "morning", "title": "Morning", "notes": "C, E, G and C"},
    {"id": "drift", "title": "Drift", "notes": "G, B, D and F"},
    {"id": "pulse", "title": "Pulse", "notes": "E, A, B and G sharp"},
]


@component
def AudioPlayerDemo():
    # A playlist: a new player per track (the key), which starts by itself once the first has ended.
    current, set_current = state(0)
    started, set_started = state(False)
    track = TRACKS[current]

    def next_track():
        set_started(True)
        set_current((current + 1) % len(TRACKS))

    return div(
        className="flex w-full max-w-md flex-col gap-4",
        children=[
            AudioPlayer(f"{SOUNDS}/morning.mp3", title="Morning", subtitle="A 12-second arpeggio"),
            p("A playlist: each track plays the next when it ends.", className="mt-2 text-sm text-zinc-500 dark:text-zinc-400"),
            div(
                children=[
                    AudioPlayer(
                        f"{SOUNDS}/{t['id']}.mp3",
                        title=t["title"],
                        subtitle=f"{t['notes']} · {current + 1} of {len(TRACKS)}",
                        autoplay=started,
                        on_ended=next_track,
                        key=t["id"],
                    )
                    for t in [track]
                ],
            ),
            AudioPlayer(f"{SOUNDS}/missing.mp3", title="A broken link"),
        ],
    )
