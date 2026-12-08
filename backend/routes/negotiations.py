"""Direct price negotiation routes (in INR) for Farm to Fork Phase 2."""

from flask import Blueprint, jsonify, request

from backend.extensions import store
from backend.schemas import (
    format_inr,
    require_fields,
    validate_choice,
    validate_positive_number,
)
from backend.stores.memory_store import utc_now_iso

negotiations_bp = Blueprint("negotiations", __name__, url_prefix="/api/negotiations")

ALLOWED_UNITS = {"kg", "quintal"}
ALLOWED_ACTORS = {"farmer", "buyer"}
ALLOWED_DECISIONS = {"accept", "reject"}
CLOSED_STATUSES = {"accepted", "rejected"}


@negotiations_bp.post("")
@negotiations_bp.post("/")
def start_negotiation():
    """Start a direct price negotiation between a buyer and farmer."""
    payload = require_fields(
        request.get_json(silent=True),
        ["crop_id", "buyer_id", "quantity", "offered_price_inr"],
    )

    crop_id = payload["crop_id"].strip()
    buyer_id = payload["buyer_id"].strip()

    crop = store.crops.get(crop_id)
    if not crop:
        return jsonify({"error": f"Crop listing '{crop_id}' not found."}), 404

    buyer = store.buyers.get(buyer_id)
    if not buyer:
        return jsonify({"error": f"Buyer '{buyer_id}' not found."}), 404

    enquiry_id = (payload.get("enquiry_id") or "").strip() or None
    if enquiry_id:
        enquiry = store.enquiries.get(enquiry_id)
        if not enquiry:
            return jsonify({"error": f"Enquiry '{enquiry_id}' not found."}), 404
        enquiry["status"] = "converted_to_negotiation"

    quantity = validate_positive_number(payload["quantity"], "quantity")
    quantity_unit = validate_choice(
        payload.get("quantity_unit", crop["quantity_unit"]),
        ALLOWED_UNITS,
        "quantity_unit",
    )
    offered_price = round(validate_positive_number(payload["offered_price_inr"], "offered_price_inr"), 2)
    price_unit = crop["price_unit"]

    negotiation_id = store.next_id("negotiation", "NEG")
    negotiation_record = {
        "id": negotiation_id,
        "crop_id": crop_id,
        "crop_name": crop["crop_name"],
        "farmer_id": crop["farmer_id"],
        "buyer_id": buyer_id,
        "enquiry_id": enquiry_id,
        "quantity": quantity,
        "quantity_unit": quantity_unit,
        "listed_price_inr": crop["price_inr"],
        "current_price_inr": offered_price,
        "current_price_display": f"{format_inr(offered_price)}/{price_unit}",
        "agreed_price_inr": None,
        "price_unit": price_unit,
        "currency": "INR",
        "status": "pending_farmer",
        "offer_history": [
            {
                "actor_role": "buyer",
                "action": "initial_offer",
                "price_inr": offered_price,
                "price_display": f"{format_inr(offered_price)}/{price_unit}",
                "note": (payload.get("note") or "").strip() or None,
                "timestamp": utc_now_iso(),
            }
        ],
        "created_at": utc_now_iso(),
    }
    store.negotiations[negotiation_id] = negotiation_record

    return (
        jsonify(
            {
                "message": "Price negotiation initiated.",
                "negotiation": negotiation_record,
            }
        ),
        201,
    )


@negotiations_bp.get("")
@negotiations_bp.get("/")
def list_negotiations():
    """List price negotiations filtered by farmer_id, buyer_id, crop_id, or status."""
    farmer_id = (request.args.get("farmer_id") or "").strip()
    buyer_id = (request.args.get("buyer_id") or "").strip()
    crop_id = (request.args.get("crop_id") or "").strip()
    status = (request.args.get("status") or "").strip().lower()

    items = list(store.negotiations.values())
    if farmer_id:
        items = [n for n in items if n["farmer_id"] == farmer_id]
    if buyer_id:
        items = [n for n in items if n["buyer_id"] == buyer_id]
    if crop_id:
        items = [n for n in items if n["crop_id"] == crop_id]
    if status:
        items = [n for n in items if n["status"] == status]

    return jsonify({"currency": "INR", "count": len(items), "negotiations": items}), 200


@negotiations_bp.get("/<negotiation_id>")
def get_negotiation(negotiation_id: str):
    """Fetch a single negotiation and its full offer history."""
    negotiation = store.negotiations.get(negotiation_id)
    if not negotiation:
        return jsonify({"error": f"Negotiation '{negotiation_id}' not found."}), 404
    return jsonify({"negotiation": negotiation}), 200


@negotiations_bp.post("/<negotiation_id>/counter")
def submit_counter_offer(negotiation_id: str):
    """Submit a counter-offer in INR from either farmer or buyer."""
    negotiation = store.negotiations.get(negotiation_id)
    if not negotiation:
        return jsonify({"error": f"Negotiation '{negotiation_id}' not found."}), 404

    if negotiation["status"] in CLOSED_STATUSES:
        return (
            jsonify({"error": f"Negotiation '{negotiation_id}' is already {negotiation['status']}."}),
            409,
        )

    payload = require_fields(
        request.get_json(silent=True),
        ["actor_role", "counter_price_inr"],
    )
    actor_role = validate_choice(payload["actor_role"], ALLOWED_ACTORS, "actor_role")
    counter_price = round(
        validate_positive_number(payload["counter_price_inr"], "counter_price_inr"),
        2,
    )
    price_unit = negotiation["price_unit"]

    negotiation["current_price_inr"] = counter_price
    negotiation["current_price_display"] = f"{format_inr(counter_price)}/{price_unit}"
    negotiation["status"] = "pending_buyer" if actor_role == "farmer" else "pending_farmer"
    negotiation["updated_at"] = utc_now_iso()
    negotiation["offer_history"].append(
        {
            "actor_role": actor_role,
            "action": "counter_offer",
            "price_inr": counter_price,
            "price_display": f"{format_inr(counter_price)}/{price_unit}",
            "note": (payload.get("note") or "").strip() or None,
            "timestamp": utc_now_iso(),
        }
    )

    return (
        jsonify(
            {
                "message": "Counter-offer recorded.",
                "negotiation": negotiation,
            }
        ),
        200,
    )


@negotiations_bp.post("/<negotiation_id>/respond")
def respond_to_negotiation(negotiation_id: str):
    """Accept or reject the current negotiated price."""
    negotiation = store.negotiations.get(negotiation_id)
    if not negotiation:
        return jsonify({"error": f"Negotiation '{negotiation_id}' not found."}), 404

    if negotiation["status"] in CLOSED_STATUSES:
        return (
            jsonify({"error": f"Negotiation '{negotiation_id}' is already {negotiation['status']}."}),
            409,
        )

    payload = require_fields(request.get_json(silent=True), ["actor_role", "decision"])
    actor_role = validate_choice(payload["actor_role"], ALLOWED_ACTORS, "actor_role")
    decision = validate_choice(payload["decision"], ALLOWED_DECISIONS, "decision")

    if decision == "accept":
        negotiation["status"] = "accepted"
        negotiation["agreed_price_inr"] = negotiation["current_price_inr"]
    else:
        negotiation["status"] = "rejected"

    negotiation["updated_at"] = utc_now_iso()
    negotiation["offer_history"].append(
        {
            "actor_role": actor_role,
            "action": decision,
            "price_inr": negotiation["current_price_inr"],
            "price_display": negotiation["current_price_display"],
            "note": (payload.get("note") or "").strip() or None,
            "timestamp": utc_now_iso(),
        }
    )

    return (
        jsonify(
            {
                "message": f"Negotiation {negotiation['status']}.",
                "negotiation": negotiation,
            }
        ),
        200,
    )
