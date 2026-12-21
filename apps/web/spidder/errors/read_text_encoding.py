from spidder import component, state, read_text, div, p, input


@component
def Notes():
    files, set_files = state([])
    encoding, set_encoding = state("utf-8")
    text, reading, error = read_text(files[0] if files else None, encoding=encoding)
    return div(input(type="file", on_change=set_files), p(text or error or "none"))
