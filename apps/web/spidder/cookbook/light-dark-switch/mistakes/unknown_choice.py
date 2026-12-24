from spidder import button, component, set_theme


@component
def Appearance():
    return button("Sepia", on_click=lambda: set_theme("sepia"))
