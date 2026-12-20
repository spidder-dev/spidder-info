from spidder import component, state, div
from spidder.ui import Textarea


@component
def TextareaDemo():
    bio, set_bio = state("Builds things for the web, mostly in Python.")
    note, set_note = state("")
    message, set_message = state("")
    story, set_story = state("")

    return div(
        className="grid w-full max-w-2xl gap-6 sm:grid-cols-2",
        children=[
            Textarea(
                bio,
                on_input=set_bio,
                label="Bio",
                hint="A line or two for your profile.",
                max_length=80,
            ),
            Textarea(
                note,
                on_input=set_note,
                label="Release notes",
                placeholder="What changed?",
                error="Write something before publishing." if not note.strip() else "",
            ),
            Textarea(
                message,
                on_input=set_message,
                label="Message",
                placeholder="Say hello…",
                variant="filled",
                rows=3,
            ),
            Textarea(
                story,
                on_input=set_story,
                label="Grows as you type",
                placeholder="Keep typing: the box grows with you.",
                variant="filled",
                rows=2,
                autogrow=True,
            ),
        ],
    )
