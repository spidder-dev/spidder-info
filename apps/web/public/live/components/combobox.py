from spidder import component, state, div, p
from spidder.ui import Combobox

COUNTRIES = [
    "Argentina", "Australia", "Brazil", "Canada", "Denmark", "Egypt", "France", "Germany", "India",
    "Indonesia", "Ireland", "Italy", "Japan", "Kenya", "Mexico", "Netherlands", "New Zealand",
    "Nigeria", "Norway", "Portugal", "Singapore", "South Africa", "Spain", "Sweden", "United Kingdom",
    "United States",
]

FRAMEWORKS = ["spidder", "React", "Svelte", "Solid", "Vue", "Angular", "Preact", "Lit"]


@component
def ComboboxDemo():
    country, set_country = state("India")
    framework, set_framework = state("")

    return div(
        className="grid min-h-96 w-full max-w-2xl content-start gap-8 sm:grid-cols-2",
        children=[
            div(
                className="flex flex-col gap-2",
                children=[
                    Combobox(COUNTRIES, country, on_change=set_country, label="Country", placeholder="Search countries…"),
                    p(f"Shipping to {country}.", className="text-sm text-zinc-500 dark:text-zinc-400"),
                ],
            ),
            div(
                className="flex flex-col gap-2",
                children=[
                    Combobox(
                        FRAMEWORKS,
                        framework,
                        on_change=set_framework,
                        label="Framework",
                        placeholder="Pick a framework…",
                        empty="No framework found.",
                        variant="button",
                    ),
                    p(f"You picked {framework}." if framework else "Nothing picked yet.", className="text-sm text-zinc-500 dark:text-zinc-400"),
                ],
            ),
        ],
    )
