from spidder import component, img


@component
def Photo():
    return img("Dusk, 1200 × 800", src="/photos/dusk.jpg", alt="A gradient from indigo to pink.")
