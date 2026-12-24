from spidder import component, state, every, div, p
from spidder.ui import Button, FilePicker, FileThumbnail, MultiFilePicker, Stack


@component
def FilePickerDemo():
    photo, set_photo = state(None)
    contract, set_contract = state(None)
    attachments, set_attachments = state([])
    photos, set_photos = state([])
    # The playground has no server, so an upload is pretended: in an app,
    # these are post()'s second and fifth names.
    uploading, set_uploading = state(False)
    progress, set_progress = state(0)
    sent, set_sent = state("")
    count = (1 if photo else 0) + len(photos)
    files_text = "1 file" if count == 1 else f"{count} files"
    # When it is done, the pickers empty and say what went, as an app's
    # post(..., then=...) would: files left in a picker look still unsent.
    every(
        0.08,
        lambda: (
            set_progress(progress + 4)
            if progress < 96
            else (set_progress(100), set_uploading(False), set_sent(f"Uploaded {files_text}."), set_photo(None), set_photos([]))
        )
        if uploading
        else None,
    )

    return div(
        className="grid w-full max-w-3xl gap-8 md:grid-cols-2",
        children=[
            div(
                className="flex flex-col gap-6",
                children=[
                    FilePicker(
                        photo,
                        set_photo,
                        label="Profile photo",
                        accept="image/*",
                        hint="PNG, JPG or GIF, up to 2 MB",
                        max_size=2_000_000,
                        uploading=uploading,
                        progress=progress,
                    ),
                    FilePicker(contract, set_contract, label="Signed contract", accept=".pdf", hint="A PDF, up to 10 MB", max_size=10_000_000),
                    Stack(
                        horizontal=True,
                        gap="sm",
                        children=[
                            Button(
                                "Upload",
                                size="sm",
                                disabled=uploading or not (photo or photos),
                                on_click=lambda: (set_progress(0), set_sent(""), set_uploading(True)),
                            ),
                            Button("Cancel", size="sm", variant="secondary", disabled=not uploading,
                                   on_click=lambda: (set_uploading(False), set_progress(0))),
                        ],
                    ),
                    # Until another file is picked.
                    p(sent, role="status", className="text-sm font-medium text-emerald-700 dark:text-emerald-300")
                    if sent and not (photo or photos)
                    else p("Upload pretends to send the profile photo and the photos.", className="text-xs text-zinc-500 dark:text-zinc-400"),
                    # FileThumbnail on its own, as the rows of a list of your own.
                    div(
                        className="flex flex-wrap gap-2",
                        children=[FileThumbnail(f, key=f["name"] + str(f["size"])) for f in attachments + photos],
                    )
                    if attachments or photos
                    else None,
                ],
            ),
            div(
                className="flex flex-col gap-6",
                children=[
                    MultiFilePicker(attachments, set_attachments, label="Attachments", hint="Any file, up to 5 of them", max_files=5),
                    MultiFilePicker(
                        photos,
                        set_photos,
                        label="Photos",
                        accept="image/*",
                        hint="Images only",
                        view="grid",
                        uploading=uploading,
                        progress=progress,
                    ),
                ],
            ),
        ],
    )
