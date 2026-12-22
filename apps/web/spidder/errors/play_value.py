from spidder import component, state, video


@component
def Player():
    at, set_at = state(0.0)
    return video(src="/media/clock.mp4", on_play=lambda seconds: set_at(seconds))
