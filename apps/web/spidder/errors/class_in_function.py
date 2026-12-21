from spidder import component, p


def make():
    class Point:
        def __init__(self, x):
            self.x = x
    return Point(1).x


@component
def Where():
    return p(str(make()))
