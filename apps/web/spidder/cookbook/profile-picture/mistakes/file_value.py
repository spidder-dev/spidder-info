from spidder import component, post, state, button, div, input


@component
def PictureForm():
    picked, set_picked = state(None)
    upload, uploading, error = post("/api/me/picture", then=lambda answer: set_picked(None))
    return div([
        input(type="file", accept="image/*", value=picked, on_change=lambda chosen: set_picked(chosen[0])),
        button("Save picture", on_click=lambda: upload({"picture": picked})),
    ])
