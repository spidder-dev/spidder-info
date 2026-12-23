from spidder import component, div, p
from spidder.ui import VirtualList

PEOPLE = [{"id": i, "name": f"Person {i}"} for i in range(5000)]


@component
def Directory():
    return div(
        VirtualList([p(person["name"], key=person["id"]) for person in PEOPLE], label="Team"),
    )
