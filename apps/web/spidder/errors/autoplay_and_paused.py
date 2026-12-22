from spidder import component, state, video


@component
def Player():
    playing, set_playing = state(False)
    return video(src="/media/clock.mp4", autoplay=True, paused=not playing)
