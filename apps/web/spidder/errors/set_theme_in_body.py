from spidder import component, div, set_theme


@component
def Article():
    set_theme("dark")
    return div("Field Notes")
