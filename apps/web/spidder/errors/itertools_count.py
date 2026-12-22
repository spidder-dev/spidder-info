import itertools
from spidder import component, p


def first_square_over(limit):
    for n in itertools.count(1):
        if n * n > limit:
            return n


@component
def Square():
    return p(str(first_square_over(50)))
