from spidder import component, put, state, button


@component
def LikeButton(post_id: int, likes: int):
    count, set_count = state(likes)
    like, liking, like_error = put(f"/api/posts/{post_id}/like", optimistic=set_count(count + 1))
    return button(f"Like {count}", on_click=lambda: like({"liked": True}))
