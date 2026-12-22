from spidder import component, state, p


@component
def Grade():
    score, set_score = state(72)
    if score >= 50:
        verdict = "pass"
    return p(f"{score}: {verdict}")
