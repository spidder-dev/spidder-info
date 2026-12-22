from functools import partial

from spidder import component, p


def power(base, exponent):
    return base ** exponent


def squares(numbers):
    square = partial(power, exponent=2)
    return [square(n) for n in numbers]


@component
def Squares():
    return p(str(squares([1, 2, 3])))
