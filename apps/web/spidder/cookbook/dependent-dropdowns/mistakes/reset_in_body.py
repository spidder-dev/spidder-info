from spidder import component, state, div, option, select

CITIES = {"France": ["Paris", "Lyon"], "Japan": ["Tokyo", "Osaka"]}


@component
def ShipTo():
    country, set_country = state("France")
    city, set_city = state("Paris")
    if city not in CITIES[country]:
        set_city("")
    return div(children=[
        select(value=country, on_change=set_country, aria_label="Country", children=[option(c, value=c, key=c) for c in CITIES]),
        select(value=city, on_change=set_city, aria_label="City", children=[option(c, value=c, key=c) for c in CITIES[country]]),
    ])
