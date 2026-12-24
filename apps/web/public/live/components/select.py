from spidder import component, state, div, p
from spidder.ui import Select


@component
def SelectDemo():
    size, set_size = state("Medium")
    country, set_country = state("")

    return div(
        className="flex w-[18rem] max-w-full flex-col gap-3",
        children=[
            Select(size, ["Small", "Medium", "Large"], on_change=set_size, label="Size"),
            Select(country, ["India", "Japan", "Peru"], on_change=set_country, label="Country",
                   placeholder="Pick a country"),
            p(f"You picked {size}." + (f" Country: {country}." if country else ""), className="text-sm text-zinc-500 dark:text-zinc-400"),
        ],
    )
