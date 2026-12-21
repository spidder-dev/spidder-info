from spidder import component, state, read_text, div, p, span, input, label, ul, li, table, thead, tbody, tr, th, td


def parse(text):
    """The CSV's columns, its rows as dicts, and what was wrong, by line number."""
    lines = text.splitlines()
    columns = [name.strip().lower() for name in lines[0].split(",")]
    if "amount" not in columns:
        return columns, [], [f"Line 1: no amount column in {columns}"]
    rows = []
    problems = []
    for number, line in enumerate(lines[1:], 2):
        if not line.strip():
            continue
        cells = [cell.strip() for cell in line.split(",")]
        if len(cells) != len(columns):
            problems.append(f"Line {number}: {len(cells)} cells, but {len(columns)} columns")
            continue
        row = dict(zip(columns, cells))
        try:
            row["amount"] = float(row["amount"])
        except ValueError:
            problems.append(f"Line {number}: “{row['amount']}” isn't a number")
            continue
        rows.append(row)
    return columns, rows, problems


@component
def Importer():
    files, set_files = state([])
    picked = files[0] if files else None

    # Read in the browser, as UTF-8, without the mark spreadsheets put first.
    text, reading, error = read_text(picked, encoding="utf-8-sig")

    columns, rows, problems = parse(text) if text else ([], [], [])
    total = sum([row["amount"] for row in rows])

    if reading:
        status = "Reading…"
    elif error:
        status = error
    elif text:
        status = f"{len(rows)} rows · columns {columns} · total {total:,.2f}"
    else:
        status = ""

    return div(
        className="flex w-[34rem] max-w-full flex-col gap-4 text-sm",
        children=[
            label(
                on_drop=set_files,
                className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-dashed border-white/20 px-4 py-6 text-center text-zinc-300 hover:border-red-500/60",
                children=[
                    span("Drop a CSV here, or choose one"),
                    span(picked["name"] if picked else "Nothing picked yet", className="font-mono text-xs text-zinc-500"),
                    input(type="file", accept=".csv,text/csv", on_change=set_files, className="sr-only"),
                ],
            ),
            p(status, className="text-amber-300" if error else "font-mono text-zinc-200") if status else None,
            table(
                className="w-full text-left font-mono text-xs text-zinc-300",
                children=[
                    thead(tr([th(name, key=name) for name in columns])),
                    tbody(
                        [
                            tr([td(f"{row[name]:.2f}" if name == "amount" else row[name], key=name) for name in columns], key=str(i))
                            for i, row in enumerate(rows)
                        ]
                    ),
                ],
            )
            if rows
            else None,
            ul(
                className="space-y-1 text-amber-300",
                children=[li(problem, key=problem) for problem in problems],
            )
            if problems
            else None,
        ],
    )
