from spidder import component, p, theme

DARK = theme() == "dark"


@component
def Appearance():
    return p("Dark" if DARK else "Light")
