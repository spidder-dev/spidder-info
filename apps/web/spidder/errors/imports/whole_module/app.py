from spidder import component, div
import widgets

@component
def App():
    return div(widgets.Badge("x"))
