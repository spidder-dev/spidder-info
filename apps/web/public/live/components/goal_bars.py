from spidder import component
from spidder.ui import GoalBars

# The last 7 days' revenue by channel, each against its goal.
GOALS = [
    {"channel": "Online", "revenue": 18949, "goal": 20000},
    {"channel": "In store", "revenue": 8821, "goal": 8000},
    {"channel": "Wholesale", "revenue": 4900, "goal": 6000},
]


@component
def GoalBarsDemo():
    return GoalBars(GOALS, name="channel", value="revenue", goal="goal", label="Revenue against goal, last 7 days", prefix="$")
