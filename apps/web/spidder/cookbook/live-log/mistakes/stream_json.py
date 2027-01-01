from spidder import component, fetch, li, ul


@component
def Log():
    lines, connected, error = fetch("/api/logs", stream="json")
    return ul([li(line["message"], key=line["id"]) for line in lines])
