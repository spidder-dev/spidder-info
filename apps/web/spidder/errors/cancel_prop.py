from spidder import component, post, div
from spidder.ui import Button


@component
def Upload():
    upload, uploading, error = post("/api/photos")
    return div(children=[Button("Cancel", disabled=not uploading, on_click=upload.cancel())])
