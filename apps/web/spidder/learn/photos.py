from spidder import component, state, post, preview, div, p, ul, li, img, input, label, button, span


def is_new_image(file, files):
    """An image whose name isn't among the files chosen already."""
    return file["type"].startswith("image/") and file["name"] not in [f["name"] for f in files]


@component
def Photos():
    files, set_files = state([])
    over, set_over = state(False)
    album, set_album = state("Holiday")
    upload, uploading, error, answer, progress = post("/learn-api/photos", then=lambda saved: set_files([]))

    return div(
        div(
            p("Drop photos here, or"),
            label(
                "choose some",
                input(
                    type="file",
                    accept="image/*",
                    multiple=True,
                    className="sr-only",
                    on_change=lambda chosen: set_files(files + [f for f in chosen if is_new_image(f, files)]),
                ),
                className="cursor-pointer rounded-lg bg-white/10 px-3 py-1.5 text-white hover:bg-white/15",
            ),
            className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed p-6 text-center text-sm "
            + ("border-red-500 bg-red-500/10 text-white" if over else "border-white/20 text-zinc-400"),
            # Each fires once, at the area's own edge, not as the drag crosses what is inside it.
            on_dragenter=lambda: set_over(True),
            on_dragleave=lambda: set_over(False),
            # The files dropped, as a file input gives them. Anything can be dropped, so keep the images.
            on_drop=lambda dropped: (set_files(files + [f for f in dropped if is_new_image(f, files)]), set_over(False)),
        ),
        ul(
            [
                li(
                    img(src=preview(f), alt="", className="aspect-square w-full rounded-lg object-cover"),
                    span(f"{f['name']} · {f['size'] / 1000:.0f} KB", className="truncate"),
                    button(
                        "Remove",
                        disabled=uploading,
                        on_click=lambda: set_files([g for g in files if g["name"] != f["name"]]),
                        className="self-start text-zinc-300 underline disabled:opacity-40",
                    ),
                    key=f["name"],
                    className="flex flex-col gap-1 text-xs text-zinc-400",
                )
                for f in files
            ],
            className="grid grid-cols-3 gap-2",
        )
        if files
        else p("No photos yet.", className="text-sm text-zinc-500"),
        div(
            input(
                value=album,
                aria_label="Album",
                on_input=lambda text: set_album(text),
                className="min-w-0 flex-1 rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 text-sm text-white",
            ),
            # A dict holding files goes as a form: the files as files, the album as text.
            button(
                f"Upload {len(files)}",
                disabled=not files or uploading,
                on_click=lambda: upload({"album": album, "photos": files}),
                className="rounded-lg bg-red-600 px-3 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-40",
            ),
            button(
                "Cancel",
                disabled=not uploading,
                on_click=upload.cancel,
                className="rounded-lg border border-white/15 px-3 py-2 text-sm text-white disabled:opacity-40",
            ),
            className="flex gap-2",
        ),
        div(
            div(className="h-full bg-red-500", style=f"width: {progress}%"),
            className="h-1.5 overflow-hidden rounded-full bg-white/10",
        )
        if uploading
        else None,
        p(f"Could not upload: {error}", className="text-sm text-red-400") if error else None,
        p(f"Saved {len(answer['saved'])} to {answer['album']}.", className="text-sm text-emerald-300") if answer else None,
        className="flex w-[30rem] max-w-full flex-col gap-4",
    )
