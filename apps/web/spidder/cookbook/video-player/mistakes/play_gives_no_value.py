from spidder import component, state, video


@component
def VideoPlayer():
    playing, set_playing = state(False)
    at, set_at = state(0.0)
    return video(
        src="/clock.mp4",
        paused=not playing,
        on_play=lambda seconds: set_at(seconds),
        on_timeupdate=set_at,
    )
