from spidder import component, state, post, div, p
from spidder.ui import Button, FilePicker, MultiFilePicker, Stack


@component
def PhotoPicker():
    cover, set_cover = state(None)
    photos, set_photos = state([])
    # Once they are saved, the pickers empty, ready for the next album.
    upload, uploading, error, answer, progress = post(
        "/learn-api/photos", then=lambda saved: (set_cover(None), set_photos([]))
    )

    return div(
        FilePicker(
            cover,
            set_cover,
            label="Cover",
            accept="image/*",
            hint="An image, up to 5 MB",
            max_size=5_000_000,
            uploading=uploading,
            progress=progress,
        ),
        MultiFilePicker(
            photos,
            set_photos,
            label="Photos",
            accept="image/*",
            hint="Images, up to 5 MB each, at most 6",
            max_size=5_000_000,
            max_files=6,
            view="grid",
            uploading=uploading,
            progress=progress,
            error=error or "",
        ),
        Stack(
            horizontal=True,
            gap="sm",
            children=[
                Button(
                    "Upload",
                    icon="upload",
                    loading=uploading,
                    # A form value that is None would go as the text "None", so wait for a cover.
                    disabled=not cover,
                    on_click=lambda: upload({"album": "Holiday", "cover": cover, "photos": photos}),
                ),
                Button("Cancel", variant="secondary", disabled=not uploading, on_click=lambda: upload.cancel()),
            ],
        ),
        p(f"Saved {len(answer['saved'])} to {answer['album']}.", className="text-sm text-emerald-700") if answer else None,
        className="flex w-[28rem] max-w-full flex-col gap-5 text-zinc-900",
    )
