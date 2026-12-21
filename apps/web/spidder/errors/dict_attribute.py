from spidder import component, h1, p, div

ACCOUNT = {"name": "Ada", "plan": "Pro"}


@component
def Account():
    return div(
        h1(ACCOUNT.name),
        p(ACCOUNT["plan"]),
    )
