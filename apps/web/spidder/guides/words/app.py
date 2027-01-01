from spidder import component, div, p, state, textarea


@component
def WordCounter():
    text, set_text = state("the cat sat on the mat and the hat")

    words = text.lower().split()
    counts = {word: words.count(word) for word in words}
    top = sorted(counts.items(), key=lambda pair: -pair[1])[:3]

    return div["mx-auto flex w-80 max-w-full flex-col gap-3 p-6"](
        textarea["rounded-md border border-zinc-500 bg-transparent p-3"](
            value=text, on_input=set_text, rows=3, aria_label="Your text"
        ),
        p["font-semibold"](f"{len(words)} words, {len(counts)} different"),
        [p(f"{word}: {n}", key=word) for word, n in top],
    )
