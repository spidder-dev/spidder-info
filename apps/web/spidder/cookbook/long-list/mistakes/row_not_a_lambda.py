from spidder import component, div, p
from spidder.ui import VirtualList

PEOPLE = [{"id": i, "name": f"Person {i}"} for i in range(5000)]


@component
def Person(person: dict):
    return p(person["name"])


@component
def Directory():
    return div(
        VirtualList(PEOPLE, row=Person, id_field="id", label="Team"),
    )
