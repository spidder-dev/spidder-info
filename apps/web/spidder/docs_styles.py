from spidder import button, component, div, input, label, p, state

CARD = {"padding": 24, "background": "white", "color": "#3f3f46"}
ROW = {"display": "flex", "gap": 10, "align_items": "center"}
COLOURS = ["crimson", "royalblue", "seagreen"]


@component
def CardMaker():
    colour, set_colour = state("crimson")
    corner, set_corner = state(12)
    return div(
        div(
            p("Asha Rao", style={"font_size": 22, "font_weight": 700, "color": colour}),
            p("Potter, Jaipur"),
            style={**CARD, "border_radius": corner, "border_top": f"6px solid {colour}"},
        ),
        label(
            "Corners",
            input(
                type="range",
                min=0,
                max=40,
                value=corner,
                on_input=lambda v: set_corner(int(v)),
            ),
            style=ROW,
        ),
        div(
            [
                button(
                    aria_label=name,
                    aria_pressed="true" if colour == name else "false",
                    on_click=lambda: set_colour(name),
                    key=name,
                    style={
                        "width": 32,
                        "height": 32,
                        "border_radius": "50%",
                        "background": name,
                        "opacity": 1 if colour == name else 0.4,
                    },
                )
                for name in COLOURS
            ],
            style=ROW,
        ),
        style={"display": "grid", "gap": 18, "width": 280, "max_width": "100%"},
    )
