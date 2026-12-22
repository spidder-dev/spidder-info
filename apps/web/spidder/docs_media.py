from spidder import component, state, div, p, span, button, input, video, source, track


def clock(seconds: float) -> str:
    whole = int(seconds)
    return f"{whole // 60}:{whole % 60:02d}"


@component
def Player():
    # State says what the video does: paused=, current_time=, volume= and
    # playback_rate= follow it, and its events keep it in step.
    playing, set_playing = state(False)
    at, set_at = state(0.0)
    length, set_length = state(0.0)
    volume, set_volume = state(1.0)
    speed, set_speed = state(1.0)
    problem, set_problem = state("")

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
                playback_rate=speed,
                on_play=lambda: set_playing(True),
                on_pause=lambda: set_playing(False),
                on_timeupdate=set_at,
                on_loadedmetadata=lambda seconds: set_length(seconds or 0.0),
                on_error=set_problem,
                on_click=lambda: set_playing(not playing),
                className="aspect-video w-full cursor-pointer rounded-lg bg-black",
            ),
            div(
                className="flex items-center gap-3",
                children=[
                    button(
                        "Pause" if playing else "Play",
                        on_click=lambda: set_playing(not playing),
                        className="w-16 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-500",
                    ),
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
                    span("Volume"),
                    input(
                        type="range",
                        min=0,
                        max=1,
                        step=0.05,
                        value=volume,
                        aria_label="Volume",
                        on_input=lambda level: set_volume(float(level)),
                        className="w-28 accent-red-600",
                    ),
                    button(
                        f"Speed {speed}×",
                        on_click=lambda: set_speed(1.5 if speed == 1.0 else 2.0 if speed == 1.5 else 1.0),
                        className="ml-auto rounded-lg border border-white/15 px-3 py-1.5 text-zinc-300 hover:border-white/30",
                    ),
                ],
            ),
            p(problem, role="alert", className="text-sm text-red-400") if problem else None,
        ],
    )
