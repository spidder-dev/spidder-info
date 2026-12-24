from spidder import component, div, set_theme


@component
def Appearance():
    set_theme("dark")
    return div("Orbit")
