"""Log in, then on to the dashboard.

A sign-in card that sends the email and password with post. While it waits,
the button says "Signing in…"; if the server says no, a sentence says why;
once it says yes, the dashboard takes the card's place, and Sign out brings
the card back.
"""

from typing import Callable

from spidder import component, state, post, focus, unique_id, div, form, h2, p
from spidder.ui import Alert, Avatar, Button, Card, Checkbox, TextField


def problem(error: str) -> str:
    """What to tell the user when signing in fails, from the server's status."""
    if error.startswith("401"):
        return "That email and password don't match. Check them and try again."
    if error.startswith("429"):
        return "Too many tries. Wait a minute, then try again."
    return f"Couldn't reach the server ({error}). Try again in a moment."


@component
def Stat(label: str, value: int):
    return div(
        className="rounded-xl bg-zinc-50 p-4 ring-1 ring-inset ring-zinc-950/5",
        children=[
            p(str(value), className="text-2xl font-semibold tabular-nums text-zinc-950"),
            p(label, className="text-sm text-zinc-500"),
        ],
    )


@component
def Dashboard(account: dict, heading: str, on_signed_out: Callable[[], None]):
    leave, leaving, leave_error = post("/api/logout", then=lambda answer: on_signed_out())
    return Card(
        className="w-full max-w-sm",
        children=[
            div(
                className="flex items-center gap-3",
                children=[
                    Avatar(account["name"]),
                    div(
                        className="min-w-0 flex-1",
                        children=[
                            # Focus moves here on signing in, so a screen reader says where the user is now.
                            h2(
                                f"Welcome back, {account['name'].split(' ')[0]}",
                                id=heading,
                                tabindex="-1",
                                className="truncate text-base font-semibold text-zinc-950 outline-none",
                            ),
                            p(account["email"], className="truncate text-sm text-zinc-500"),
                        ],
                    ),
                ],
            ),
            div(
                className="grid grid-cols-2 gap-3",
                children=[Stat("Tasks due today", account["tasks_due"]), Stat("Unread messages", account["unread"])],
            ),
            Alert("Couldn't sign you out", f"{leave_error}. Try again.", tone="error") if leave_error else None,
            Button("Sign out", on_click=lambda: leave(), variant="secondary", loading=leaving, className="w-full"),
        ],
    )


@component
def Login():
    account, set_account = state(None)
    email, set_email = state("")
    password, set_password = state("")
    show, set_show = state(False)
    tried, set_tried = state(False)
    ids = unique_id("login")

    def signed_in(answer):
        set_password("")
        set_show(False)
        set_tried(False)
        set_account(answer)
        focus(f"{ids}-welcome")

    def signed_out():
        set_account(None)
        focus(f"{ids}-password")

    send, signing_in, error = post("/api/login", then=lambda answer: signed_in(answer))

    email_error = "" if "@" in email else "Enter the email you signed up with."
    password_error = "" if password else "Enter your password."

    def submit():
        set_tried(True)
        if not email_error and not password_error:
            send({"email": email.strip(), "password": password})

    return (
        Dashboard(account, heading=f"{ids}-welcome", on_signed_out=signed_out)
        if account
        else Card(
            title="Sign in",
            description="Try ada@example.com with the password analytical.",
            className="w-full max-w-sm",
            children=form(
                on_submit=submit,
                className="flex flex-col gap-4",
                children=[
                    TextField(
                        email, on_input=set_email, label="Email", type="email", autocomplete="username",
                        error=email_error if tried else "",
                    ),
                    TextField(
                        password, on_input=set_password, label="Password", type="text" if show else "password",
                        autocomplete="current-password", id=f"{ids}-password", error=password_error if tried else "",
                    ),
                    Checkbox(show, on_change=set_show, label="Show password"),
                    Alert("Couldn't sign you in", problem(error), tone="error") if error and not signing_in else None,
                    Button("Signing in…" if signing_in else "Sign in", type="submit", loading=signing_in, className="w-full"),
                ],
            ),
        )
    )
