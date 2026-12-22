from spidder import component, state, div
from spidder.ui import Slider


@component
def SliderDemo():
    volume, set_volume = state(60)
    price, set_price = state(250)
    brightness, set_brightness = state(80)
    blur, set_blur = state(0.4)

    return div(
        className="grid w-full max-w-2xl gap-x-10 gap-y-8 sm:grid-cols-2",
        children=[
            Slider(volume, on_input=set_volume, label="Volume", suffix="%"),
            Slider(price, on_input=set_price, label="Budget (₹)", min=0, max=1000, step=50),
            Slider(brightness, on_input=set_brightness, label="Brightness", suffix="%", variant="thick"),
            Slider(blur, on_input=set_blur, label="Blur", min=0, max=1, step=0.1, variant="thick"),
            Slider(30, on_input=set_volume, label="Locked", suffix="%", disabled=True),
        ],
    )
