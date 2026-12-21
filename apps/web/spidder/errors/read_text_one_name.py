from spidder import component, state, read_text, div, p, input


@component
def Notes():
    files, set_files = state([])
    text = read_text(files[0] if files else None)
    return div(input(type="file", accept=".txt", on_change=set_files), p(text or "Pick a file"))
