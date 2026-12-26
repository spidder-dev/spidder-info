"""A small server for the recipe: run it, then run the app with spidder dev.

    pip install fastapi uvicorn
    uvicorn server:app --port 8001
    spidder dev app.py --api http://127.0.0.1:8001

api.py is made from this file. Change a model or a route here, and make it again:

    spidder api server:app --out api.py
"""

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI()


class Product(BaseModel):
    id: int
    name: str
    shelf: str
    in_stock: int
    reorder_at: int
    supplier: str | None = None


class Movement(BaseModel):
    by: int


PRODUCTS = [
    Product(id=1, name="Dot-grid notebook", shelf="A1", in_stock=34, reorder_at=10, supplier="Northfold Paper"),
    Product(id=2, name="Brass rollerball", shelf="A3", in_stock=6, reorder_at=8, supplier="Halden Works"),
    Product(id=3, name="Felt desk mat", shelf="B2", in_stock=0, reorder_at=4, supplier="Halden Works"),
    Product(id=4, name="Pencil set", shelf="B4", in_stock=58, reorder_at=20, supplier="Northfold Paper"),
    Product(id=5, name="Ceramic mug", shelf="C1", in_stock=3, reorder_at=6),
    Product(id=6, name="Linen tote", shelf="C2", in_stock=21, reorder_at=10, supplier="Northfold Paper"),
]


def find(product_id: int) -> Product:
    for product in PRODUCTS:
        if product.id == product_id:
            return product
    raise HTTPException(404, "No such product.")


@app.get("/api/products")
def list_products(search: str | None = None, low: bool = False) -> list[Product]:
    return [
        product
        for product in PRODUCTS
        if (search or "").strip().lower() in product.name.lower() and (not low or product.in_stock <= product.reorder_at)
    ]


@app.get("/api/products/{product_id}")
def get_product(product_id: int) -> Product:
    return find(product_id)


@app.post("/api/products/{product_id}/stock")
def move_stock(product_id: int, movement: Movement) -> Product:
    product = find(product_id)
    if product.in_stock + movement.by < 0:
        raise HTTPException(409, f"Only {product.in_stock} left on the shelf.")
    product.in_stock += movement.by
    return product
