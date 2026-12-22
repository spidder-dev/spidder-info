from spidder import component, put, state, button


@component
def LikeButton(post_id: int):
    liked, set_liked = state(False)

    def toggle():
        set_liked(not liked)
        like, liking, like_error = put(f"/api/posts/{post_id}/like")
        like({"liked": not liked})

    return button("Liked" if liked else "Like", aria_pressed="true" if liked else "false", on_click=toggle)
