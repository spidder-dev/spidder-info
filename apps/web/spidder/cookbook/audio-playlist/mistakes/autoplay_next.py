from spidder import component, state, audio

TRACKS = ["morning", "drift", "pulse"]


@component
def AudioPlaylist():
    current, set_current = state(0)
    playing, set_playing = state(False)
    return audio(
        src=f"/{TRACKS[current]}.mp3",
        autoplay=True,
        paused=not playing,
        on_ended=lambda: set_current((current + 1) % len(TRACKS)),
    )
