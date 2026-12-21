from spidder import component, ul, li


@component
def Tags(*names):
    return ul([li(name) for name in names])
