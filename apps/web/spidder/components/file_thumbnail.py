from typing import Callable, Optional

from spidder import component, state, div, p, span, button, label, input, textarea
from spidder.ui import Button, FileThumbnail, Icon

# A message box with attachments. FileThumbnail draws each file's square:
# the picture of an image, or a page with the file's type. The names, sizes,
# x buttons and messages around it are this app's own code.

# Files with no picture can be made up. An image can't: preview() shows only
# a file the person picked, so the conversation starts with these two.
EARLIER = [
    {
        "id": 0,
        "text": "Here are the Q3 report and the budget.",
        "files": [
            {"name": "Q3 report.pdf", "size": 1_240_000, "type": "application/pdf"},
            {"name": "budget.xlsx", "size": 86_000, "type": "application/vnd.ms-excel"},
        ],
    },
]


def size_text(size):
    return f"{size} B" if size < 1000 else f"{size / 1000:.0f} KB" if size < 1_000_000 else f"{size / 1_000_000:.1f} MB"


def file_key(file):
    return f"{file['name']}/{file['size']}"


@component
def Attachment(file: dict, on_remove: Optional[Callable[[], None]] = None):
    """A file as a chip: its thumbnail, name and size, and an x to remove it."""
    return div(
        FileThumbnail(file),
        div(
            p(file["name"], className="max-w-[10rem] truncate text-[13px] font-medium text-zinc-900"),
            p(size_text(file["size"]), className="text-xs text-zinc-500"),
            className="min-w-0",
        ),
        button(
            Icon("x", size="sm"),
            type="button",
            aria_label=f"Remove {file['name']}",
            className="grid size-6 place-items-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700",
            on_click=lambda: on_remove(),
        )
        if on_remove
        else None,
        className="flex min-w-0 items-center gap-2.5 rounded-xl bg-white p-1.5 pr-2 shadow-sm ring-1 ring-zinc-950/5",
    )


@component
def FileThumbnailDemo():
    text, set_text = state("")
    attached, set_attached = state([])
    messages, set_messages = state(EARLIER)
    keys = [file_key(f) for f in attached]

    return div(
        # The conversation: each message's images as tiles, other files as chips.
        div(
            [
                div(
                    div(
                        [
                            div(FileThumbnail(f, size="fill"), key=file_key(f), className="size-28 overflow-hidden rounded-xl")
                            for f in message["files"]
                            if f["type"].startswith("image/")
                        ],
                        className="flex flex-wrap justify-end gap-1.5",
                    ),
                    div(
                        [Attachment(f, key=file_key(f)) for f in message["files"] if not f["type"].startswith("image/")],
                        className="flex flex-wrap justify-end gap-1.5",
                    ),
                    p(message["text"], className="rounded-2xl rounded-br-md bg-zinc-900 px-3.5 py-2 text-sm text-white")
                    if message["text"]
                    else None,
                    key=str(message["id"]),
                    className="flex max-w-[85%] flex-col items-end gap-1.5",
                )
                for message in messages
            ],
            className="flex flex-col items-end gap-3",
        ),
        # The message being written, with what is attached to it so far.
        div(
            div(
                [
                    Attachment(f, key=file_key(f), on_remove=lambda: set_attached([a for a in attached if file_key(a) != file_key(f)]))
                    for f in attached
                ],
                className="flex flex-wrap gap-2",
            )
            if attached
            else None,
            textarea(
                value=text,
                on_input=set_text,
                rows=2,
                placeholder="Write a message, and attach some files…",
                className="w-full resize-none bg-transparent px-2 py-1 text-sm outline-none placeholder:text-zinc-400",
            ),
            div(
                label(
                    Icon("plus", size="sm"),
                    "Attach",
                    input(
                        type="file",
                        multiple=True,
                        className="sr-only",
                        on_change=lambda chosen: set_attached(list(attached) + [f for f in chosen if file_key(f) not in keys]),
                    ),
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-zinc-600 "
                    "hover:bg-zinc-200/60 focus-within:ring-2 focus-within:ring-zinc-900/20",
                ),
                Button(
                    "Send",
                    size="sm",
                    end_icon="arrow-right",
                    disabled=not (text.strip() or attached),
                    on_click=lambda: (
                        set_messages(messages + [{"id": len(messages), "text": text.strip(), "files": attached}]),
                        set_text(""),
                        set_attached([]),
                    ),
                ),
                className="flex items-center justify-between",
            ),
            className="flex flex-col gap-2 rounded-2xl bg-zinc-50 p-2 ring-1 ring-zinc-950/10 focus-within:ring-zinc-950/25",
        ),
        p(
            "Each square is a FileThumbnail: an image shows itself, any other file its type. "
            "The names, sizes and x buttons are the app's own.",
            className="text-xs text-zinc-500",
        ),
        className="flex w-[34rem] max-w-full flex-col gap-4 text-zinc-900",
    )
