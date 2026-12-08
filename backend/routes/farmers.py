"""Farmer registration and profile routes."""

import re

from flask import Blueprint, jsonify, request, session
from werkzeug.security import check_password_hash, generate_password_hash

from backend.extensions import store
from backend.schemas import (
    ValidationError,
    require_fields,
    sanitize_user,
    validate_optional_email,
    validate_password,
    validate_phone,
)
from backend.stores.memory_store import utc_now_iso

farmers_bp = Blueprint("farmers", __name__, url_prefix="/api/farmers")


def _normalize_digits(phone: str) -> str:
    return re.sub(r"\D", "", phone)[-10:]


@farmers_bp.post("/register")
def register_farmer():
    """Register a farmer with securely hashed password credentials."""
    payload = require_fields(
        request.get_json(silent=True),
        ["full_name", "phone", "location", "farm_name", "password"],
    )

    phone = validate_phone(payload["phone"], "phone")
    email = validate_optional_email(payload.get("email"), "email")
    password = validate_password(payload["password"], "password")
    normalized_phone = _normalize_digits(phone)

    if any(_normalize_digits(farmer["phone"]) == normalized_phone for farmer in store.farmers.values()):
        return (
            jsonify({"error": "A farmer with this phone number is already registered."}),
            409,
        )

    primary_crops = payload.get("primary_crops", [])
    if isinstance(primary_crops, str):
        primary_crops = [item.strip() for item in primary_crops.split(",") if item.strip()]
    elif not isinstance(primary_crops, list):
        raise ValidationError(
            "Field 'primary_crops' must be a list or comma-separated text.",
            field="primary_crops",
        )

    farmer_id = store.next_id("farmer", "FRM")
    farmer_record = {
        "id": farmer_id,
        "role": "farmer",
        "full_name": payload["full_name"].strip(),
        "farm_name": payload["farm_name"].strip(),
        "phone": phone,
        "email": email,
        "location": payload["location"].strip(),
        "primary_crops": [str(crop).strip() for crop in primary_crops if str(crop).strip()],
        "password_hash": generate_password_hash(password),
        "is_demo": False,
        "created_at": utc_now_iso(),
    }
    store.farmers[farmer_id] = farmer_record

    session["user_id"] = farmer_id
    session["role"] = "farmer"

    return (
        jsonify(
            {
                "message": "Farmer registered and signed in successfully.",
                "farmer": sanitize_user(farmer_record),
            }
        ),
        201,
    )


@farmers_bp.post("/login")
def login_farmer():
    """Authenticate a farmer using phone number and password."""
    payload = require_fields(request.get_json(silent=True), ["phone", "password"])
    phone = validate_phone(payload["phone"], "phone")
    password = payload.get("password")
    if not isinstance(password, str) or not password:
        raise ValidationError("Password is required.", field="password")

    normalized_phone = _normalize_digits(phone)
    for farmer in store.farmers.values():
        if _normalize_digits(farmer["phone"]) == normalized_phone:
            if check_password_hash(farmer["password_hash"], password):
                session["user_id"] = farmer["id"]
                session["role"] = "farmer"
                return (
                    jsonify(
                        {
                            "message": f"Welcome back, {farmer['full_name']}.",
                            "farmer": sanitize_user(farmer),
                        }
                    ),
                    200,
                )
            return jsonify({"error": "Invalid farmer phone number or password."}), 401

    return (
        jsonify({"error": "Invalid farmer phone number or password."}),
        401,
    )


@farmers_bp.get("")
@farmers_bp.get("/")
def list_farmers():
    """List registered farmers with optional location filter."""
    location = (request.args.get("location") or "").strip().lower()
    farmers = [sanitize_user(f) for f in store.farmers.values()]
    if location:
        farmers = [f for f in farmers if location in f["location"].lower()]

    return jsonify({"count": len(farmers), "farmers": farmers}), 200


@farmers_bp.get("/<farmer_id>")
def get_farmer(farmer_id: str):
    """Fetch a single farmer profile by ID."""
    farmer = store.farmers.get(farmer_id)
    if not farmer:
        return jsonify({"error": f"Farmer '{farmer_id}' not found."}), 404
    return jsonify({"farmer": sanitize_user(farmer)}), 200
