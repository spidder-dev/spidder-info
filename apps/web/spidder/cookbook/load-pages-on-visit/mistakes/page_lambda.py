from spidder import Router, component, h1


@component
def Overview():
    return h1("Overview")


@component
def Billing():
    return h1("Billing")


@component
def App():
    return Router({"/": Overview, "/billing": lambda: Billing()})
