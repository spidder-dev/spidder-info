from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

app = FastAPI()


class Dish(BaseModel):
    id: int
    name: str
    votes: int


dishes = [
    Dish(id=1, name="Masala dosa", votes=4),
    Dish(id=2, name="Ramen", votes=3),
    Dish(id=3, name="Falafel wrap", votes=2),
]


@app.get("/api/dishes")
def list_dishes() -> list[Dish]:
    return sorted(dishes, key=lambda dish: -dish.votes)


@app.post("/api/dishes/{dish_id}/vote")
def vote(dish_id: int) -> Dish:
    for dish in dishes:
        if dish.id == dish_id:
            dish.votes += 1
            return dish
    raise HTTPException(404, "No such dish.")


# The page. Keep this line last: it answers every address that no route above has.
app.mount("/", StaticFiles(directory="web/dist", html=True))
