"""Buyer enquiry routes for Farm to Fork Phase 2."""

from flask import Blueprint, jsonify, request

from backend.extensions import store
from backend.schemas import (
    format_inr,
    require_fields,
    validate_choice,
    validate_positive_number,
)
from backend.stores.memory_store import utc_now_iso

enquiries_bp = Blueprint("enquiries", __name__, url_prefix="/api/enquiries")

ALLOWED_UNITS = {"kg", "quintal"}
ALLOWED_ENQUIRY_STATUSES = {"open", "responded", "converted_to_negotiation", "closed"}


@enquiries_bp.post("")
@enquiries_bp.post("/")
def create_enquiry():
    """Create a buyer enquiry against a crop listing."""
    payload = require_fields(
        request.get_json(silent=True),
        ["crop_id", "buyer_id", "requested_quantity"],
    )

    crop_id = payload["crop_id"].strip()
    buyer_id = payload["buyer_id"].strip()

    crop = store.crops.get(crop_id)
    if not crop:
        return jsonify({"error": f"Crop listing '{crop_id}' not found."}), 404

    buyer = store.buyers.get(buyer_id)
    if not buyer:
        return jsonify({"error": f"Buyer '{buyer_id}' not found."}), 404

    requested_quantity = validate_positive_number(payload["requested_quantity"], "requested_quantity")
    quantity_unit = validate_choice(
        payload.get("quantity_unit", crop["quantity_unit"]),
        ALLOWED_UNITS,
        "quantity_unit",
    )

    proposed_price_inr = None
    proposed_price_display = None
    if payload.get("proposed_price_inr") is not None:
        proposed_price_inr = round(
            validate_positive_number(payload["proposed_price_inr"], "proposed_price_inr"),
            2,
        )
        proposed_price_display = f"{format_inr(proposed_price_inr)}/{crop['price_unit']}"

    enquiry_id = store.next_id("enquiry", "ENQ")
    enquiry_record = {
        "id": enquiry_id,
        "crop_id": crop_id,
        "crop_name": crop["crop_name"],
        "farmer_id": crop["farmer_id"],
        "buyer_id": buyer_id,
        "buyer_name": buyer["full_name"],
        "requested_quantity": requested_quantity,
        "quantity_unit": quantity_unit,
        "proposed_price_inr": proposed_price_inr,
        "proposed_price_display": proposed_price_display,
        "currency": "INR",
        "message": (payload.get("message") or "").strip() or None,
        "status": "open",
        "created_at": utc_now_iso(),
    }
    store.enquiries[enquiry_id] = enquiry_record

    return (
        jsonify(
            {
                "message": "Buyer enquiry submitted successfully.",
                "enquiry": enquiry_record,
            }
        ),
        201,
    )


@enquiries_bp.get("")
@enquiries_bp.get("/")
def list_enquiries():
    """List buyer enquiries filtered by farmer_id, buyer_id, crop_id, or status."""
    farmer_id = (request.args.get("farmer_id") or "").strip()
    buyer_id = (request.args.get("buyer_id") or "").strip()
    crop_id = (request.args.get("crop_id") or "").strip()
    status = (request.args.get("status") or "").strip().lower()

    enquiries = list(store.enquiries.values())
    if farmer_id:
        enquiries = [e for e in enquiries if e["farmer_id"] == farmer_id]
    if buyer_id:
        enquiries = [e for e in enquiries if e["buyer_id"] == buyer_id]
    if crop_id:
        enquiries = [e for e in enquiries if e["crop_id"] == crop_id]
    if status:
        enquiries = [e for e in enquiries if e["status"] == status]

    return jsonify({"count": len(enquiries), "enquiries": enquiries}), 200


@enquiries_bp.get("/<enquiry_id>")
def get_enquiry(enquiry_id: str):
    """Fetch a single enquiry by ID."""
    enquiry = store.enquiries.get(enquiry_id)
    if not enquiry:
        return jsonify({"error": f"Enquiry '{enquiry_id}' not found."}), 404
    return jsonify({"enquiry": enquiry}), 200


@enquiries_bp.patch("/<enquiry_id>/status")
def update_enquiry_status(enquiry_id: str):
    """Update the status of an enquiry."""
    enquiry = store.enquiries.get(enquiry_id)
    if not enquiry:
        return jsonify({"error": f"Enquiry '{enquiry_id}' not found."}), 404

    payload = require_fields(request.get_json(silent=True), ["status"])
    enquiry["status"] = validate_choice(payload["status"], ALLOWED_ENQUIRY_STATUSES, "status")
    enquiry["updated_at"] = utc_now_iso()

    return jsonify({"message": "Enquiry status updated.", "enquiry": enquiry}), 200
