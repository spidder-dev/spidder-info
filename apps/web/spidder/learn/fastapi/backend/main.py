from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI()


class Book(BaseModel):
    id: int
    title: str
    author: str
    copies: int


class NewBook(BaseModel):
    title: str = Field(min_length=1)
    author: str = Field(min_length=1)
    copies: int = 1


books = [
    Book(id=1, title="The Hobbit", author="J. R. R. Tolkien", copies=2),
    Book(id=2, title="Kindred", author="Octavia E. Butler", copies=1),
    Book(id=3, title="Dune", author="Frank Herbert", copies=3),
]


@app.get("/api/books")
def list_books(search: str = "") -> list[Book]:
    return [book for book in books if search.lower() in book.title.lower()]


@app.post("/api/books")
def add_book(new: NewBook) -> Book:
    book = Book(id=len(books) + 1, title=new.title, author=new.author, copies=new.copies)
    books.append(book)
    return book


@app.post("/api/books/{book_id}/borrow")
def borrow_book(book_id: int) -> Book:
    for book in books:
        if book.id == book_id:
            if book.copies == 0:
                raise HTTPException(409, "Every copy is out.")
            book.copies -= 1
            return book
    raise HTTPException(404, "No such book.")
