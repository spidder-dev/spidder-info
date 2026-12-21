from spidder import component, Router, a, div, h1, nav


@component
def Overview():
    return h1("Overview")


@component
def Team():
    return h1("Team")


@component
def App():
    return div([
        nav([a("Overview", href="/"), a("Team", href="/team")]),
        Router({"/": Overview(), "/team": Team()}),
    ])
