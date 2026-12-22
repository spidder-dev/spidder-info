from spidder import component, li, ul

PEOPLE = ["Grace", "Ada", "Linus"]
PEOPLE.sort()


@component
def People():
    return ul([li(name, key=name) for name in PEOPLE])
