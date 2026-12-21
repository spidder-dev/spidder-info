"""Signup form with validation.

Each field shows its error once you leave it, and submitting too early says how
many fields are left to fix.
"""

from spidder import component, state, div, form, p, ul, li, span
from spidder.ui import Alert, Button, Card, Checkbox, Icon, TextField


def name_error(name: str) -> str:
    return "" if name.strip() else "Enter your name."


def email_error(email: str) -> str:
    if not email:
        return "Enter your email address."
    parts = email.split("@")
    if len(parts) != 2 or not parts[0] or "." not in parts[1] or " " in email:
        return "Enter an email like ada@example.com."
    return ""


def password_rules(password: str) -> list:
    return [
        ("At least 8 characters", len(password) >= 8),
        ("A letter", password.lower() != password.upper()),
        ("A number", any([c.isdigit() for c in password])),
    ]


def password_error(password: str) -> str:
    return "" if all([met for _, met in password_rules(password)]) else "Choose a stronger password."


def visible(errors: dict, left: set, tried: bool) -> dict:
    """The errors to show: a field's once the user has left it, all of them once they try to submit."""
    shown = {}
    for field, error in errors.items():
        shown[field] = error if tried or field in left else ""
    return shown


@component
def Rule(text: str, met: bool, flagged: bool):
    return li(
        className="flex items-center gap-2 "
        + ("text-emerald-700" if met else "font-medium text-red-600" if flagged else "text-zinc-500"),
        children=[Icon("check" if met else "x" if flagged else "minus", size="sm"), span(text)],
    )


@component
def Welcome(name: str, email: str, on_restart):
    return Card(
        className="w-full max-w-sm",
        children=[
            div(
                className="flex flex-col items-center text-center",
                children=[
                    div(
                        className="flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/50",
                        children=[Icon("success", size="lg")],
                    ),
                    p(f"Welcome aboard, {name.split()[0]}!", className="mt-5 text-lg font-semibold tracking-tight text-zinc-950"),
                    p(f"We sent a confirmation link to {email}.", className="mt-1.5 text-sm text-zinc-500"),
                    Button("Start over", on_click=on_restart, variant="secondary", className="mt-6 w-full"),
                ],
            ),
        ],
    )


@component
def SignupForm():
    name, set_name = state("")
    email, set_email = state("")
    password, set_password = state("")
    agreed, set_agreed = state(False)
    left, set_left = state(set())  # the fields the user has been in and left
    tried, set_tried = state(False)  # pressed "Create account" at least once
    done, set_done = state(False)

    errors = {
        "name": name_error(name),
        "email": email_error(email),
        "password": password_error(password),
        "terms": "" if agreed else "Accept the terms to continue.",
    }
    shown = visible(errors, left, tried)
    count = len([error for error in errors.values() if error])

    def leave(field):
        set_left(left | {field})

    def submit():
        set_tried(True)
        set_done(count == 0)

    def restart():
        set_name("")
        set_email("")
        set_password("")
        set_agreed(False)
        set_left(set())
        set_tried(False)
        set_done(False)

    return Welcome(name, email, on_restart=restart) if done else Card(
        title="Create your account",
        description="Free for 14 days. No card needed.",
        className="w-full max-w-sm",
        children=[
            form(
                on_submit=submit,
                className="flex flex-col gap-4",
                children=[
                    Alert(
                        "Check your details",
                        f"{count} {'field needs' if count == 1 else 'fields need'} your attention.",
                        tone="error",
                    )
                    if tried and count
                    else None,
                    TextField(
                        name, on_input=set_name, label="Full name", placeholder="Ada Lovelace", autocomplete="name",
                        hint="First and last name.", error=shown["name"], on_blur=lambda: leave("name"),
                    ),
                    TextField(
                        email, on_input=set_email, label="Email", type="email", icon="mail", autocomplete="email",
                        placeholder="ada@example.com", hint="We'll send a confirmation link.", error=shown["email"],
                        on_blur=lambda: leave("email"),
                    ),
                    div(
                        children=[
                            TextField(
                                password, on_input=set_password, label="Password", type="password",
                                autocomplete="new-password", on_blur=lambda: leave("password"),
                            ),
                            # The rules turn red in place of an error line, so nothing below moves.
                            ul(
                                className="mt-2 flex flex-col gap-1 text-xs",
                                children=[Rule(text, met, shown["password"] != "") for text, met in password_rules(password)],
                            ),
                        ],
                    ),
                    div(
                        children=[
                            Checkbox(agreed, on_change=set_agreed, label="I agree to the terms and privacy policy"),
                            p(
                                className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600",
                                children=[Icon("error", size="sm"), span(shown["terms"])],
                            )
                            if shown["terms"]
                            else None,
                        ]
                    ),
                    Button("Create account", type="submit", className="mt-1 w-full"),
                ],
            ),
        ],
    )
