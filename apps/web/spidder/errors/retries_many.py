from spidder import component, fetch, ul, li


@component
def Songs():
    songs, loading, error = fetch("/api/songs", retries=100)
    return ul([li(song["title"], key=song["title"]) for song in songs or []])
