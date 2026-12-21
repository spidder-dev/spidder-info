from spidder import component, svg, rect


@component
def Icon():
    return svg(rect(width=10, height=10, rx=2), viewBox="0 0 10 10")
