import numpy as np
from spidder import component, p


@component
def Average():
    return p(f"{np.mean([4, 8, 9])}")
