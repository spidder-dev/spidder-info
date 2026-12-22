from spidder import component, state, img, p


@component
def Photo():
    problem, set_problem = state("")
    return p(
        img(src="/photos/dusk.jpg", alt="A gradient from indigo to pink.", on_error=lambda why: set_problem(why)),
        problem,
    )
