from spidder import Router, component, div, p, state

account, set_account = state(None)


@component
def Invoices(signed_in: bool):
    return p("Your invoices") if signed_in else p("Sign in first")


@component
def App():
    return div(Router({"/invoices": Invoices}))
