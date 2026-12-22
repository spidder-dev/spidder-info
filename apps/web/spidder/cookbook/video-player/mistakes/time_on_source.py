from spidder import component, state, source, video


@component
def VideoPlayer():
    at, set_at = state(0.0)
    return video(
        source(src="/clock.webm", type="video/webm", current_time=at),
        source(src="/clock.mp4", type="video/mp4", current_time=at),
        on_timeupdate=set_at,
    )
