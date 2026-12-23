from spidder import component, state, put, preview, div, p, img, input, label, button


@component
def Avatar():
    photo, set_photo = state(None)
    # Five names: the fifth is how much of the file has gone, 0 to 100.
    upload, uploading, error, answer, progress = put("/learn-api/avatar")

    return div(
        div(
            # preview() gives an address the browser can show the file from, before it is sent.
            img(src=preview(photo), alt="", className="size-20 rounded-full object-cover ring-1 ring-white/15")
            if photo
            else div("?", className="flex size-20 items-center justify-center rounded-full bg-zinc-800 text-2xl text-zinc-500"),
            label(
                "Choose a photo",
                # A file input gives the list of files picked: take the first.
                input(
                    type="file",
                    accept="image/*",
                    className="sr-only",
                    on_change=lambda files: set_photo(files[0] if files else None),
                ),
                className="cursor-pointer rounded-lg border border-white/15 px-3 py-2 text-sm text-white hover:bg-white/5",
            ),
            className="flex items-center gap-4",
        ),
        p(f"{photo['name']} · {photo['type']} · {photo['size'] / 1000:.0f} KB", className="text-sm text-zinc-400")
        if photo
        else p("No photo chosen.", className="text-sm text-zinc-500"),
        button(
            f"Uploading… {progress}%" if uploading else "Upload",
            disabled=not photo or uploading,
            # The file on its own: sent as its bytes, with its type.
            on_click=lambda: upload(photo),
            className="rounded-lg bg-red-600 px-3 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-40",
        ),
        div(
            div(className="h-full bg-red-500", style=f"width: {progress}%"),
            className="h-1.5 overflow-hidden rounded-full bg-white/10",
        )
        if uploading
        else None,
        p(f"Could not upload: {error}", className="text-sm text-red-400") if error else None,
        p(f"Saved: {answer['size']:,} bytes of {answer['type']}.", className="text-sm text-emerald-300") if answer else None,
        className="flex w-[22rem] max-w-full flex-col gap-4",
    )
