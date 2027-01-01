from spidder import component, every, fetch, state, li, ul


@component
def Log():
    lines, set_lines = state([])
    new, loading, error, reload = fetch("/api/logs")
    every(1, lambda: lines.extend(new))
    return ul([li(line["message"], key=line["id"]) for line in lines])
