from spidder import component, state, fetch, ul, li


@component
def Songs():
    shown, set_shown = state([])
    songs, loading, error = fetch("/api/songs", optimistic=lambda: set_shown([]))
    return ul([li(song["title"], key=song["title"]) for song in songs or []])
