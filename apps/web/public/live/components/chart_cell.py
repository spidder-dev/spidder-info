from spidder import component, div
from spidder.ui import ChartCell, Table

MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

SHOPS = [
    {"shop": "Pune", "sales": [42, 44, 43, 47, 49, 52, 51, 55, 58, 61, 64, 69], "profit": [21, 24, 19, 28, 31, 27, 34, 36, 33, 39, 42, 48], "goal": 96},
    {"shop": "Nagpur", "sales": [31, 30, 33, 32, 31, 32, 33, 31, 32, 33, 32, 33], "profit": [-32, -29, -21, -17, -9, -4, 3, 9, 14, 18, 23, 27], "goal": 71},
    {"shop": "Nashik", "sales": [58, 55, 54, 49, 46, 41, 38, 33, 29, 24, 19, 14], "profit": [19, 17, 12, 15, 8, 4, -3, -7, -6, -12, -15, -19], "goal": 38},
    # It opened in May, and was closed in September.
    {"shop": "Solapur", "sales": [None, None, None, None, 8, 14, 19, 22, None, 21, 26, 31], "profit": None, "goal": 54},
]


def thousands(value: int) -> str:
    return f"−${-value}k" if value < 0 else f"${value}k"


COLUMNS = [
    {"key": "shop", "label": "Shop"},
    {"key": "sales", "label": "Sales", "chart": "line", "points": MONTHS, "format": thousands, "sortable": False},
    {"key": "profit", "label": "Profit", "chart": "bars", "points": MONTHS, "format": thousands, "sortable": False},
    {"key": "goal", "label": "Of its goal", "chart": "progress"},
]


@component
def ChartCellDemo():
    charted = {column["key"]: column for column in COLUMNS if column.get("chart")}
    return div(
        Table(
            COLUMNS,
            SHOPS,
            label="Shops",
            cell=lambda row, key: ChartCell(charted[key], row) if key in charted else None,
        ),
        className="w-[42rem] max-w-full",
    )
