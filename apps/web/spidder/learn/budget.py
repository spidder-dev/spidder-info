from dataclasses import dataclass
from enum import Enum

from spidder import component, state, div, form, input, select, option, button, ul, li, span, p


class Category(Enum):
    FOOD = "Food"
    TRAVEL = "Travel"
    FUN = "Fun"


class Money:
    """An amount in cents, so 0.10 + 0.20 is exactly 0.30."""

    def __init__(self, cents=0):
        self.cents = cents

    @classmethod
    def parse(cls, text):
        return cls(round(float(text) * 100))

    def __add__(self, other):
        return Money(self.cents + other.cents)

    def __sub__(self, other):
        return Money(self.cents - other.cents)

    def __neg__(self):
        return Money(-self.cents)

    def __lt__(self, other):
        return self.cents < other.cents

    def __eq__(self, other):
        return isinstance(other, Money) and self.cents == other.cents

    def __hash__(self):
        return hash(self.cents)

    def __str__(self):
        sign = "−" if self.cents < 0 else ""
        return f"{sign}{abs(self.cents) / 100:,.2f}"

    def __repr__(self):
        return f"Money({self.cents})"


@dataclass(frozen=True)
class Expense:
    id: int
    what: str
    amount: Money
    category: Category


class OverBudget(ValueError):
    pass


class Budget:
    def __init__(self, limit, expenses=None):
        self.limit = limit
        self.expenses = list(expenses) if expenses else []

    @property
    def spent(self):
        total = Money()
        for expense in self.expenses:
            total = total + expense.amount
        return total

    @property
    def left(self):
        return self.limit - self.spent

    def added(self, expense):
        """A new budget with one more expense: this one is never changed."""
        bigger = Budget(self.limit, self.expenses)
        bigger.expenses.append(expense)
        if bigger.left < Money():
            raise OverBudget(f"That goes {-bigger.left} over the limit")
        return bigger

    def removed(self, id):
        return Budget(self.limit, [e for e in self.expenses if e.id != id])

    def by_category(self):
        totals = {}
        for expense in self.expenses:
            totals[expense.category] = totals.get(expense.category, Money()) + expense.amount
        return totals

    def __len__(self):
        return len(self.expenses)


START = Budget(
    Money(30000),
    [
        Expense(1, "Groceries", Money(6420), Category.FOOD),
        Expense(2, "Train to Leeds", Money(4850), Category.TRAVEL),
        Expense(3, "Cinema", Money(1200), Category.FUN),
    ],
)


@component
def Budgeting():
    budget, set_budget = state(START)
    what, set_what = state("")
    amount, set_amount = state("")
    category, set_category = state("Food")
    error, set_error = state("")
    next_id, set_next_id = state(4)

    def add():
        try:
            expense = Expense(next_id, what.strip() or "Something", Money.parse(amount), Category(category))
            set_budget(budget.added(expense))
            set_next_id(next_id + 1)
            set_what("")
            set_amount("")
            set_error("")
        except OverBudget as message:
            set_error(str(message))
        except ValueError:
            set_error(f"“{amount}” isn't an amount")

    biggest_first = sorted(budget.expenses, key=lambda e: e.amount, reverse=True)
    totals = budget.by_category()

    return div(
        className="flex w-[30rem] max-w-full flex-col gap-4 text-sm",
        children=[
            p(
                f"{len(budget)} expenses · spent {budget.spent} of {budget.limit} · {budget.left} left",
                className="font-mono text-white",
            ),
            ul(
                className="divide-y divide-white/10",
                children=[
                    li(
                        className="flex items-center gap-3 py-2",
                        children=[
                            span(expense.what, className="flex-1"),
                            span(expense.category.value, className="text-zinc-500"),
                            span(str(expense.amount), className="w-20 text-right font-mono"),
                            button(
                                "×",
                                aria_label=f"Remove {expense.what}",
                                on_click=lambda: set_budget(budget.removed(expense.id)),
                                className="size-7 rounded-md border border-white/15 text-white hover:bg-white/10",
                            ),
                        ],
                        key=expense.id,
                    )
                    for expense in biggest_first
                ],
            ),
            p(
                " · ".join([f"{c.value} {totals[c]}" for c in Category if c in totals]),
                className="text-zinc-400",
            ),
            form(
                on_submit=add,
                className="flex flex-wrap gap-2",
                children=[
                    input(
                        value=what,
                        on_input=set_what,
                        placeholder="What",
                        aria_label="What",
                        className="w-32 rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 text-white placeholder:text-zinc-500",
                    ),
                    input(
                        value=amount,
                        on_input=set_amount,
                        placeholder="Amount",
                        aria_label="Amount",
                        className="w-24 rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 font-mono text-white placeholder:text-zinc-500",
                    ),
                    select(
                        value=category,
                        on_change=set_category,
                        aria_label="Category",
                        className="rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 text-white",
                        children=[option(c.value, value=c.value, key=c.value) for c in Category],
                    ),
                    button("Add", type="submit", className="rounded-lg bg-red-600 px-4 py-2 font-medium text-white"),
                ],
            ),
            p(error, className="text-amber-300") if error else None,
        ],
    )
