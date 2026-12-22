from spidder import Router, component, div, p


@component
def Order(number: str):
    return p(f"Order {int(number)}")


@component
def Broken(error: str):
    return p(f"This page didn't load: {error}")


@component
def App():
    return div(Router({"/orders/<number>": Order}, error=Broken))
