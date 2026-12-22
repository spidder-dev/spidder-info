from spidder import component, state, put, button


@component
def Like():
    liked, set_liked = state(False)
    like, liking, like_error = put("/api/like", optimistic=set_liked(True))
    return button("Liked" if liked else "Like", on_click=lambda: like(not liked))
