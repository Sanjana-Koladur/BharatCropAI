"""Buyer registration and profile routes."""

import re

from flask import Blueprint, jsonify, request, session
from werkzeug.security import check_password_hash, generate_password_hash

from backend.extensions import store
from backend.schemas import (
    ValidationError,
    require_fields,
    sanitize_user,
    validate_choice,
    validate_optional_email,
    validate_password,
    validate_phone,
)
from backend.stores.memory_store import utc_now_iso

buyers_bp = Blueprint("buyers", __name__, url_prefix="/api/buyers")

ALLOWED_BUYER_TYPES = {"consumer", "retailer", "restaurant", "supermarket", "bulk_buyer"}


def _normalize_digits(phone: str) -> str:
    return re.sub(r"\D", "", phone)[-10:]


@buyers_bp.post("/register")
def register_buyer():
    """Register a buyer with securely hashed password credentials."""
    payload = require_fields(
        request.get_json(silent=True),
        ["full_name", "phone", "location", "buyer_type", "password"],
    )

    buyer_type = validate_choice(payload["buyer_type"], ALLOWED_BUYER_TYPES, "buyer_type")
    phone = validate_phone(payload["phone"], "phone")
    email = validate_optional_email(payload.get("email"), "email")
    password = validate_password(payload["password"], "password")
    normalized_phone = _normalize_digits(phone)

    if any(_normalize_digits(buyer["phone"]) == normalized_phone for buyer in store.buyers.values()):
        return (
            jsonify({"error": "A buyer with this phone number is already registered."}),
            409,
        )

    buyer_id = store.next_id("buyer", "BUY")
    buyer_record = {
        "id": buyer_id,
        "role": "buyer",
        "full_name": payload["full_name"].strip(),
        "buyer_type": buyer_type,
        "organization_name": (payload.get("organization_name") or "").strip() or None,
        "phone": phone,
        "email": email,
        "location": payload["location"].strip(),
        "password_hash": generate_password_hash(password),
        "is_demo": False,
        "created_at": utc_now_iso(),
    }
    store.buyers[buyer_id] = buyer_record

    session["user_id"] = buyer_id
    session["role"] = "buyer"

    return (
        jsonify(
            {
                "message": "Buyer registered and signed in successfully.",
                "buyer": sanitize_user(buyer_record),
            }
        ),
        201,
    )


@buyers_bp.post("/login")
def login_buyer():
    """Authenticate a buyer using phone number and password."""
    payload = require_fields(request.get_json(silent=True), ["phone", "password"])
    phone = validate_phone(payload["phone"], "phone")
    password = payload.get("password")
    if not isinstance(password, str) or not password:
        raise ValidationError("Password is required.", field="password")

    normalized_phone = _normalize_digits(phone)
    for buyer in store.buyers.values():
        if _normalize_digits(buyer["phone"]) == normalized_phone:
            if check_password_hash(buyer["password_hash"], password):
                session["user_id"] = buyer["id"]
                session["role"] = "buyer"
                return (
                    jsonify(
                        {
                            "message": f"Welcome back, {buyer['full_name']}.",
                            "buyer": sanitize_user(buyer),
                        }
                    ),
                    200,
                )
            return jsonify({"error": "Invalid buyer phone number or password."}), 401

    return (
        jsonify({"error": "Invalid buyer phone number or password."}),
        401,
    )


@buyers_bp.get("")
@buyers_bp.get("/")
def list_buyers():
    """List registered buyers with optional buyer_type and location filters."""
    buyer_type = (request.args.get("buyer_type") or "").strip().lower()
    location = (request.args.get("location") or "").strip().lower()

    buyers = [sanitize_user(b) for b in store.buyers.values()]
    if buyer_type:
        buyers = [b for b in buyers if b["buyer_type"] == buyer_type]
    if location:
        buyers = [b for b in buyers if location in b["location"].lower()]

    return jsonify({"count": len(buyers), "buyers": buyers}), 200


@buyers_bp.get("/<buyer_id>")
def get_buyer(buyer_id: str):
    """Fetch a single buyer profile by ID."""
    buyer = store.buyers.get(buyer_id)
    if not buyer:
        return jsonify({"error": f"Buyer '{buyer_id}' not found."}), 404
    return jsonify({"buyer": sanitize_user(buyer)}), 200
