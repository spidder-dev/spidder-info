from spidder import component, state, audio

TRACKS = ["morning", "drift", "pulse"]


@component
def AudioPlaylist():
    current, set_current = state(0)
    at, set_at = state(0.0)
    return audio(
        src=f"/{TRACKS[current]}.mp3",
        on_timeupdate=set_at,
        on_ended=lambda seconds: set_current(current + 1),
    )
