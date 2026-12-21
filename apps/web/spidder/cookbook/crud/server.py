"""A small server for the recipe: run it, then run the app with spidder dev.

    pip install fastapi uvicorn
    uvicorn server:app --port 8000
    spidder dev app.py --api http://127.0.0.1:8000

It keeps the contacts in memory, so they start again when it restarts.
"""

from fastapi import FastAPI, HTTPException, Response
from pydantic import BaseModel

app = FastAPI()


class Contact(BaseModel):
    name: str
    email: str


contacts = [
    {"id": 1, "name": "Ada Lovelace", "email": "ada@example.com"},
    {"id": 2, "name": "Grace Hopper", "email": "grace@example.com"},
    {"id": 3, "name": "Alan Turing", "email": "alan@example.com"},
]
next_id = 4


def check(contact: Contact, other_than: int = 0) -> dict:
    """The contact, tidied, or an error: 422 for a blank name or a bad email, 409 for an email already in use."""
    name, email = contact.name.strip(), contact.email.strip()
    if not name or "@" not in email:
        raise HTTPException(422, "Enter a name and an email")
    if any(c["email"].lower() == email.lower() and c["id"] != other_than for c in contacts):
        raise HTTPException(409, "That email is already on the list")
    return {"name": name, "email": email}


def find(contact_id: int) -> dict:
    for contact in contacts:
        if contact["id"] == contact_id:
            return contact
    raise HTTPException(404, "No such contact")


@app.get("/api/contacts")
def list_contacts():
    return contacts


@app.post("/api/contacts", status_code=201)
def add_contact(contact: Contact):
    global next_id
    added = {"id": next_id, **check(contact)}
    next_id += 1
    contacts.append(added)
    return added


@app.put("/api/contacts/{contact_id}")
def edit_contact(contact_id: int, contact: Contact):
    found = find(contact_id)
    found.update(check(contact, other_than=contact_id))
    return found


@app.delete("/api/contacts/{contact_id}", status_code=204)
def delete_contact(contact_id: int):
    contacts.remove(find(contact_id))
    return Response(status_code=204)
