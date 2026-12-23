from spidder import component, state, div, input

FIRST_LINES = [{"id": 1, "item": "Hosting, first year", "qty": "12", "price": "19.50"}]


@component
def Invoice():
    lines, set_lines = state(FIRST_LINES)

    def change(line_id, field, text):
        for line in lines:
            if line["id"] == line_id:
                line[field] = text
        set_lines(lines)

    return div(
        [
            input(value=line["qty"], on_input=lambda text: change(line["id"], "qty", text), aria_label="Quantity", key=line["id"])
            for line in lines
        ],
    )
