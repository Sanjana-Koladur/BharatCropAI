"""Crop listings routes for Farm to Fork Phase 2."""

from flask import Blueprint, jsonify, request

from backend.extensions import store
from backend.schemas import (
    ValidationError,
    format_inr,
    require_fields,
    validate_choice,
    validate_positive_number,
)
from backend.stores.memory_store import utc_now_iso

crops_bp = Blueprint("crops", __name__, url_prefix="/api/crops")

ALLOWED_CATEGORIES = {"vegetables", "fruits", "grains", "pulses", "spices", "other"}
ALLOWED_UNITS = {"kg", "quintal"}
ALLOWED_CROP_STATUSES = {"available", "sold_out", "archived"}


@crops_bp.get("")
@crops_bp.get("/")
def list_crops():
    """List crop listings with optional category, location, farmer_id, status, or search filter."""
    category = (request.args.get("category") or "").strip().lower()
    location = (request.args.get("location") or "").strip().lower()
    farmer_id = (request.args.get("farmer_id") or "").strip()
    status = (request.args.get("status") or "").strip().lower()
    search = (request.args.get("search") or "").strip().lower()

    crops = list(store.crops.values())
    if category:
        crops = [c for c in crops if c["category"] == category]
    if location:
        crops = [c for c in crops if location in c["location"].lower()]
    if farmer_id:
        crops = [c for c in crops if c["farmer_id"] == farmer_id]
    if status:
        crops = [c for c in crops if c["status"] == status]
    if search:
        crops = [
            c
            for c in crops
            if search in c["crop_name"].lower()
            or search in c["farmer_name"].lower()
            or search in c["location"].lower()
        ]

    return jsonify({"currency": "INR", "count": len(crops), "crops": crops}), 200


@crops_bp.post("")
@crops_bp.post("/")
def create_crop():
    """Create a new crop listing denominated in Indian Rupees (INR)."""
    payload = require_fields(
        request.get_json(silent=True),
        ["farmer_id", "crop_name", "category", "quantity", "price_inr", "location"],
    )

    farmer_id = payload["farmer_id"].strip()
    farmer = store.farmers.get(farmer_id)
    if not farmer:
        return jsonify({"error": f"Farmer '{farmer_id}' not found."}), 404

    category = validate_choice(payload["category"], ALLOWED_CATEGORIES, "category")
    quantity = validate_positive_number(payload["quantity"], "quantity")
    price_inr = validate_positive_number(payload["price_inr"], "price_inr")

    quantity_unit = validate_choice(payload.get("quantity_unit", "kg"), ALLOWED_UNITS, "quantity_unit")
    price_unit = validate_choice(payload.get("price_unit", "kg"), ALLOWED_UNITS, "price_unit")

    crop_name = payload["crop_name"].strip()
    lower_name = crop_name.lower()
    if "tomato" in lower_name:
        image_path = "images/crop-tomatoes.svg"
    elif "onion" in lower_name:
        image_path = "images/crop-onions.svg"
    elif "potato" in lower_name:
        image_path = "images/crop-potatoes.svg"
    elif "mango" in lower_name:
        image_path = "images/crop-mangoes.svg"
    else:
        image_path = "images/about-direct.svg"

    crop_id = store.next_id("crop", "CRP")
    crop_record = {
        "id": crop_id,
        "farmer_id": farmer_id,
        "farmer_name": farmer["full_name"],
        "crop_name": crop_name,
        "category": category,
        "location": payload["location"].strip(),
        "quantity": quantity,
        "quantity_unit": quantity_unit,
        "price_inr": round(price_inr, 2),
        "price_unit": price_unit,
        "price_display": f"{format_inr(price_inr)}/{price_unit}",
        "currency": "INR",
        "image": image_path,
        "status": "available",
        "description": (payload.get("description") or "").strip() or None,
        "is_demo": False,
        "created_at": utc_now_iso(),
    }
    store.crops[crop_id] = crop_record

    return (
        jsonify(
            {
                "message": "Crop listing created successfully.",
                "crop": crop_record,
            }
        ),
        201,
    )


@crops_bp.get("/<crop_id>")
def get_crop(crop_id: str):
    """Fetch a single crop listing by ID."""
    crop = store.crops.get(crop_id)
    if not crop:
        return jsonify({"error": f"Crop listing '{crop_id}' not found."}), 404
    return jsonify({"crop": crop}), 200


@crops_bp.patch("/<crop_id>")
def update_crop(crop_id: str):
    """Update an existing crop listing's price, quantity, status, or description."""
    crop = store.crops.get(crop_id)
    if not crop:
        return jsonify({"error": f"Crop listing '{crop_id}' not found."}), 404

    payload = request.get_json(silent=True)
    if not isinstance(payload, dict) or not payload:
        raise ValidationError("Request body must be a non-empty JSON object.")

    if "quantity" in payload:
        crop["quantity"] = validate_positive_number(payload["quantity"], "quantity")
    if "price_inr" in payload:
        new_price = validate_positive_number(payload["price_inr"], "price_inr")
        crop["price_inr"] = round(new_price, 2)
        crop["price_display"] = f"{format_inr(new_price)}/{crop['price_unit']}"
    if "price_unit" in payload:
        crop["price_unit"] = validate_choice(payload["price_unit"], ALLOWED_UNITS, "price_unit")
        crop["price_display"] = f"{format_inr(crop['price_inr'])}/{crop['price_unit']}"
    if "status" in payload:
        crop["status"] = validate_choice(payload["status"], ALLOWED_CROP_STATUSES, "status")
    if "description" in payload:
        crop["description"] = (payload["description"] or "").strip() or None

    crop["updated_at"] = utc_now_iso()
    return jsonify({"message": "Crop listing updated.", "crop": crop}), 200


@crops_bp.delete("/<crop_id>")
def delete_crop(crop_id: str):
    """Remove a crop listing from the Phase 2 in-memory store."""
    crop = store.crops.pop(crop_id, None)
    if not crop:
        return jsonify({"error": f"Crop listing '{crop_id}' not found."}), 404
    return jsonify({"message": f"Crop listing '{crop_id}' deleted."}), 200
