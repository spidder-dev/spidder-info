from spidder import component, div, h1, input, label, p, state


@component
def Number(name, value, on_change):
    return label["flex items-center justify-between gap-4"](
        name,
        input(
            className="w-28 rounded-md border border-zinc-500 bg-transparent px-3 py-1.5 text-right",
            value=value,
            on_input=on_change,
            inputmode="decimal",
        ),
    )


@component
def SplitTheBill():
    bill, set_bill = state("84.50")
    people, set_people = state("3")
    tip, set_tip = state("10")

    ready = all(n.replace(".", "", 1).isdigit() for n in [bill, people, tip]) and float(people) >= 1
    total = float(bill) * (1 + float(tip) / 100) if ready else 0
    each = f"{total / float(people):.2f} each" if ready else "Fill in all three numbers"

    return div["mx-auto flex w-80 max-w-full flex-col gap-4 p-6"](
        h1["text-xl font-semibold"]("Split the bill"),
        Number("Bill", bill, set_bill),
        Number("People", people, set_people),
        Number("Tip, in %", tip, set_tip),
        p["text-2xl font-semibold tabular-nums"](each, aria_live="polite"),
    )
