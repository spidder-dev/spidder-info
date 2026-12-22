from spidder import component, state, div, p, span, button, input, select, option, video, source, track

SPEEDS = ["0.5", "1", "1.5", "2"]


def clock(seconds: float) -> str:
    whole = int(seconds)
    return f"{whole // 60}:{whole % 60:02d}"


@component
def Player():
    # What we want the video to do. paused=, current_time=, volume= and
    # playback_rate= send it to the video.
    playing, set_playing = state(False)
    at, set_at = state(0.0)
    volume, set_volume = state(1.0)
    muted, set_muted = state(False)
    speed, set_speed = state("1")
    # What only the video knows. Its events tell us.
    length, set_length = state(0.0)
    ended, set_ended = state(False)
    problem, set_problem = state("")

    def started():
        set_playing(True)
        set_ended(False)

    def finished():
        set_ended(True)
        set_playing(False)

    return div(
        className="flex w-full max-w-md flex-col gap-3",
        children=[
            video(
                source(src="/media/clock.webm", type="video/webm"),
                source(src="/media/clock.mp4", type="video/mp4"),
                track(kind="captions", src="/media/clock.vtt", srclang="en", label="English", default=True),
                poster="/media/clock.jpg",
                preload="metadata",
                playsinline=True,
                aria_label="A 20-second clock",
                paused=not playing,
                current_time=at,
                volume=volume,
                muted=muted,
                playback_rate=float(speed),
                on_play=started,
                on_pause=lambda: set_playing(False),
                on_ended=finished,
                on_timeupdate=set_at,
                on_loadedmetadata=lambda seconds: set_length(seconds or 0.0),
                on_error=set_problem,
                on_click=lambda: set_playing(not playing),
                className="aspect-video w-full cursor-pointer rounded-lg bg-black",
            ),
            div(
                className="flex items-center gap-2",
                children=[
                    button(
                        "Replay" if ended else "Pause" if playing else "Play",
                        on_click=lambda: (set_at(0.0), set_playing(True)) if ended else set_playing(not playing),
                        className="w-20 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-500",
                    ),
                    button("−5 s", aria_label="Back 5 seconds", on_click=lambda: set_at(max(0.0, at - 5)),
                           className="rounded-lg border border-white/15 px-2 py-1.5 text-xs text-zinc-300 hover:border-white/30"),
                    button("+5 s", aria_label="Forward 5 seconds", on_click=lambda: set_at(min(length, at + 5)),
                           className="rounded-lg border border-white/15 px-2 py-1.5 text-xs text-zinc-300 hover:border-white/30"),
                    input(
                        type="range",
                        min=0,
                        max=length,
                        step=0.1,
                        value=at,
                        aria_label="Position",
                        on_input=lambda moved: set_at(float(moved)),
                        className="min-w-0 flex-1 accent-red-600",
                    ),
                    span(f"{clock(at)} / {clock(length)}", className="font-mono text-xs tabular-nums text-zinc-400"),
                ],
            ),
            div(
                className="flex items-center gap-3 text-xs text-zinc-400",
                children=[
                    button(
                        "Unmute" if muted else "Mute",
                        on_click=lambda: set_muted(not muted),
                        className="w-16 rounded-lg border border-white/15 px-2 py-1.5 text-zinc-300 hover:border-white/30",
                    ),
                    input(
                        type="range",
                        min=0,
                        max=1,
                        step=0.05,
                        value=volume,
                        aria_label="Volume",
                        disabled=muted,
                        on_input=lambda level: set_volume(float(level)),
                        className="w-24 accent-red-600 disabled:opacity-40",
                    ),
                    select(
                        [option(f"{s}×", value=s) for s in SPEEDS],
                        value=speed,
                        aria_label="Speed",
                        on_change=set_speed,
                        className="ml-auto rounded-lg border border-white/15 bg-transparent px-2 py-1.5 text-zinc-300",
                    ),
                ],
            ),
            p(problem, role="alert", className="text-sm text-red-400") if problem else None,
        ],
    )
