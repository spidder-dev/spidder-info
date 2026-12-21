from spidder import component, Router, a, div, h1, nav


@component
def Projects():
    return a("Apollo", href="/projects/apollo")


@component
def Project(id: str):
    return h1(f"Project {id}")


@component
def App():
    return div([
        nav([a("Projects", href="/projects")]),
        Router({"/projects": Projects, "/projects/<slug>": Project}),
    ])
