from typing import Callable

from spidder import component, state, fetch, put, delete, div, ul, li, span, button, p


@component
def SongRow(song: dict, on_removed: Callable[[], None]):
    starred, set_starred = state(song["starred"])
    gone, set_gone = state(False)

    # Both show their change at once, and put it back if the server says no.
    star, starring, star_error = put(
        f"/learn-api/songs/{song['id']}/star",
        retries=3,
        optimistic=lambda on: set_starred(on),
    )
    remove, removing, remove_error = delete(
        f"/learn-api/songs/{song['id']}",
        retries=3,
        optimistic=lambda _: set_gone(True),
        then=on_removed,
    )
    problem = star_error or remove_error

    return li(
        button(
            "★" if starred else "☆",
            aria_label=f"Unstar {song['title']}" if starred else f"Star {song['title']}",
            aria_pressed="true" if starred else "false",
            disabled=starring,
            on_click=lambda: star(not starred),
            className="w-6 text-lg leading-none " + ("text-red-500" if starred else "text-zinc-500 hover:text-zinc-300"),
        ),
        div(
            span(song["title"], className="truncate text-zinc-100"),
            span(
                f"Not saved: {problem}" if problem else song["artist"],
                className="truncate text-xs " + ("text-amber-300" if problem else "text-zinc-500"),
            ),
            className="flex min-w-0 flex-1 flex-col",
        ),
        button(
            "Remove",
            aria_label=f"Remove {song['title']}",
            disabled=removing,
            on_click=remove,
            className="text-xs text-zinc-400 hover:text-white disabled:opacity-40",
        ),
        className="hidden" if gone else "flex items-center gap-3 py-2",
    )


@component
def Playlist():
    # A busy server or a dropped connection is tried again: 4 tries in all.
    songs, loading, error, reload = fetch("/learn-api/songs", retries=3)

    if loading:
        status = "Loading…" if songs is None else "Refreshing…"
    elif error:
        status = f"Could not load: {error}"
    else:
        status = f"{len(songs)} songs"

    return div(
        div(
            p(status, aria_live="polite", className="text-amber-300" if error else "text-zinc-400"),
            button(
                "Reload",
                on_click=reload,
                disabled=loading,
                className="rounded-lg border border-white/15 px-3 py-1.5 text-zinc-200 hover:border-white/30 disabled:opacity-40",
            ),
            className="flex items-center justify-between gap-3",
        ),
        ul(
            [SongRow(song, key=song["id"], on_removed=reload) for song in songs],
            className="divide-y divide-white/10",
        )
        if songs
        else None,
        className="flex w-[26rem] max-w-full flex-col gap-3 text-sm",
    )
