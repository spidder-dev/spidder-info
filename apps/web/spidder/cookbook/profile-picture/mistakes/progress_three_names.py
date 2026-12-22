from spidder import component, post, state, div
from spidder.ui import FilePicker


@component
def PictureForm():
    picked, set_picked = state(None)
    upload, uploading, error = post("/api/me/picture")
    return div([
        FilePicker(picked, on_change=set_picked, uploading=uploading, progress=progress),
    ])
