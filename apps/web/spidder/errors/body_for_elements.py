from spidder import component, state, ul, li


@component
def Names():
    names, set_names = state(["Ada", "Grace"])
    rows = []
    for name in names:
        rows.append(li(name))
    return ul(rows)
