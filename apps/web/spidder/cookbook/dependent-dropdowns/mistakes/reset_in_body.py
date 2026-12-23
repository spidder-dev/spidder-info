from spidder import component, state, div, option, select

CITIES = {"France": ["Paris", "Lyon"], "Japan": ["Tokyo", "Osaka"]}


@component
def ShipTo():
    country, set_country = state("France")
    city, set_city = state("Paris")
    if city not in CITIES[country]:
        set_city("")
    return div(
        select([option(c, value=c, key=c) for c in CITIES], value=country, on_change=set_country, aria_label="Country"),
        select([option(c, value=c, key=c) for c in CITIES[country]], value=city, on_change=set_city, aria_label="City"),
    )
