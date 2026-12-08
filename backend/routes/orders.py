"""Order management routes (in INR) for Farm to Fork Phase 2."""

from flask import Blueprint, jsonify, request

from backend.extensions import store
from backend.schemas import (
    format_inr,
    require_fields,
    validate_choice,
    validate_positive_number,
)
from backend.stores.memory_store import utc_now_iso

orders_bp = Blueprint("orders", __name__, url_prefix="/api/orders")

ALLOWED_UNITS = {"kg", "quintal"}
ALLOWED_DELIVERY_MODES = {"farm_pickup", "direct_delivery"}
ALLOWED_ORDER_STATUSES = {
    "pending_confirmation",
    "confirmed",
    "packed",
    "in_transit",
    "completed",
    "cancelled",
}


def _convert_quantity_to_price_units(quantity: float, quantity_unit: str, price_unit: str) -> float:
    """Convert order quantity into the crop's pricing unit (1 quintal = 100 kg)."""
    if quantity_unit == price_unit:
        return quantity
    if quantity_unit == "kg" and price_unit == "quintal":
        return quantity / 100.0
    if quantity_unit == "quintal" and price_unit == "kg":
        return quantity * 100.0
    return quantity


@orders_bp.post("")
@orders_bp.post("/")
def create_order():
    """Create a direct farmer-to-buyer order denominated in INR."""
    payload = require_fields(
        request.get_json(silent=True),
        ["crop_id", "buyer_id", "quantity"],
    )

    crop_id = payload["crop_id"].strip()
    buyer_id = payload["buyer_id"].strip()

    crop = store.crops.get(crop_id)
    if not crop:
        return jsonify({"error": f"Crop listing '{crop_id}' not found."}), 404

    buyer = store.buyers.get(buyer_id)
    if not buyer:
        return jsonify({"error": f"Buyer '{buyer_id}' not found."}), 404

    quantity = validate_positive_number(payload["quantity"], "quantity")
    quantity_unit = validate_choice(
        payload.get("quantity_unit", crop["quantity_unit"]),
        ALLOWED_UNITS,
        "quantity_unit",
    )

    if crop["status"] != "available":
        return jsonify({"error": f"Crop '{crop['crop_name']}' is currently {crop['status']}."}), 409

    qty_in_crop_units = _convert_quantity_to_price_units(quantity, quantity_unit, crop["quantity_unit"])
    if qty_in_crop_units > float(crop["quantity"]):
        return (
            jsonify(
                {
                    "error": (
                        f"Requested quantity exceeds available stock "
                        f"({crop['quantity']} {crop['quantity_unit']} available)."
                    )
                }
            ),
            400,
        )

    delivery_mode = validate_choice(
        payload.get("delivery_mode", "farm_pickup"),
        ALLOWED_DELIVERY_MODES,
        "delivery_mode",
    )

    negotiation_id = (payload.get("negotiation_id") or "").strip() or None
    if negotiation_id:
        negotiation = store.negotiations.get(negotiation_id)
        if not negotiation:
            return jsonify({"error": f"Negotiation '{negotiation_id}' not found."}), 404
        if negotiation["status"] != "accepted":
            return (
                jsonify({"error": "Orders from a negotiation require status 'accepted'."}),
                409,
            )
        agreed_unit_price = negotiation["agreed_price_inr"]
        price_unit = negotiation["price_unit"]
    else:
        raw_price = payload.get("agreed_price_inr", crop["price_inr"])
        agreed_unit_price = round(validate_positive_number(raw_price, "agreed_price_inr"), 2)
        price_unit = crop["price_unit"]

    billable_units = _convert_quantity_to_price_units(quantity, quantity_unit, price_unit)
    total_amount_inr = round(billable_units * agreed_unit_price, 2)

    order_id = store.next_id("order", "ORD")
    order_record = {
        "id": order_id,
        "crop_id": crop_id,
        "crop_name": crop["crop_name"],
        "farmer_id": crop["farmer_id"],
        "farmer_name": crop["farmer_name"],
        "buyer_id": buyer_id,
        "buyer_name": buyer["full_name"],
        "negotiation_id": negotiation_id,
        "quantity": quantity,
        "quantity_unit": quantity_unit,
        "agreed_unit_price_inr": agreed_unit_price,
        "price_unit": price_unit,
        "unit_price_display": f"{format_inr(agreed_unit_price)}/{price_unit}",
        "total_amount_inr": total_amount_inr,
        "total_amount_display": format_inr(total_amount_inr),
        "currency": "INR",
        "delivery_mode": delivery_mode,
        "delivery_address": (payload.get("delivery_address") or "").strip() or None,
        "status": "confirmed" if negotiation_id else "pending_confirmation",
        "created_at": utc_now_iso(),
    }
    store.orders[order_id] = order_record

    remaining_qty = round(float(crop["quantity"]) - qty_in_crop_units, 2)
    crop["quantity"] = max(0, int(remaining_qty) if remaining_qty.is_integer() else remaining_qty)
    if crop["quantity"] <= 0:
        crop["status"] = "sold_out"

    return (
        jsonify(
            {
                "message": "Order created successfully.",
                "order": order_record,
            }
        ),
        201,
    )


@orders_bp.get("")
@orders_bp.get("/")
def list_orders():
    """List orders filtered by farmer_id, buyer_id, or status."""
    farmer_id = (request.args.get("farmer_id") or "").strip()
    buyer_id = (request.args.get("buyer_id") or "").strip()
    status = (request.args.get("status") or "").strip().lower()

    orders = list(store.orders.values())
    if farmer_id:
        orders = [o for o in orders if o["farmer_id"] == farmer_id]
    if buyer_id:
        orders = [o for o in orders if o["buyer_id"] == buyer_id]
    if status:
        orders = [o for o in orders if o["status"] == status]

    return jsonify({"currency": "INR", "count": len(orders), "orders": orders}), 200


@orders_bp.get("/<order_id>")
def get_order(order_id: str):
    """Fetch a single order by ID."""
    order = store.orders.get(order_id)
    if not order:
        return jsonify({"error": f"Order '{order_id}' not found."}), 404
    return jsonify({"order": order}), 200


@orders_bp.patch("/<order_id>/status")
def update_order_status(order_id: str):
    """Update order fulfillment status."""
    order = store.orders.get(order_id)
    if not order:
        return jsonify({"error": f"Order '{order_id}' not found."}), 404

    payload = require_fields(request.get_json(silent=True), ["status"])
    order["status"] = validate_choice(payload["status"], ALLOWED_ORDER_STATUSES, "status")
    order["updated_at"] = utc_now_iso()

    return jsonify({"message": "Order status updated.", "order": order}), 200
