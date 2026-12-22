from spidder import component, navigate, p, state

account, set_account = state(None)


@component
def Invoices():
    if not account:
        navigate("/login?next=%2Finvoices")
    return p("Your invoices")
