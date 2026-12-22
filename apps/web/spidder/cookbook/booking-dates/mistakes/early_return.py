from datetime import date

from spidder import component, state, p


@component
def Stay():
    check_in, set_check_in = state("2027-01-08")
    check_out, set_check_out = state("")
    if not check_out:
        return p("Pick a check-out date.")
    nights = (date.fromisoformat(check_out) - date.fromisoformat(check_in)).days
    return p(f"{nights} nights")
