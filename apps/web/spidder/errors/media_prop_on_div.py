from spidder import component, state, div, video


@component
def Player():
    playing, set_playing = state(False)
    return div(video(src="/media/clock.mp4"), paused=not playing)
