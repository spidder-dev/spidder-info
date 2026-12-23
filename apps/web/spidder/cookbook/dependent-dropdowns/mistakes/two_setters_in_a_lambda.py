from spidder import component, state, div, option, select

CITIES = {"France": ["Paris", "Lyon"], "Japan": ["Tokyo", "Osaka"]}


@component
def ShipTo():
    country, set_country = state("France")
    city, set_city = state("Paris")
    return div(
        select(
            [option(c, value=c, key=c) for c in CITIES],
            value=country,
            on_change=lambda picked: set_country(picked) and set_city(""),
            aria_label="Country",
        ),
        select([option(c, value=c, key=c) for c in CITIES[country]], value=city, on_change=set_city, aria_label="City"),
    )
