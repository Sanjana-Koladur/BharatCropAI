"""Comprehensive route and workflow tests for Farm to Fork Phase 2 backend."""

import pytest

from backend.app import create_app
from backend.extensions import store


@pytest.fixture()
def client():
    """Provide a Flask test client with a clean in-memory store per test."""
    app = create_app("testing")
    store.reset()
    with app.test_client() as test_client:
        yield test_client


def test_health_and_api_index(client):
    health_resp = client.get("/api/health")
    assert health_resp.status_code == 200
    health_data = health_resp.get_json()
    assert health_data["status"] == "ok"
    assert health_data["currency"] == "INR"
    assert health_data["database_integrated"] is False
    assert health_data["external_apis_integrated"] is False

    index_resp = client.get("/api/")
    assert index_resp.status_code == 200
    assert "farmers" in index_resp.get_json()["routes"]


def test_frontend_served_unchanged(client):
    resp = client.get("/")
    assert resp.status_code == 200
    assert b"From Farmers to Consumers" in resp.data

    css_resp = client.get("/css/styles.css")
    assert css_resp.status_code == 200

    blocked_resp = client.get("/backend/config.py")
    assert blocked_resp.status_code == 404


def test_farmer_and_buyer_registration(client):
    farmer_resp = client.post(
        "/api/farmers/register",
        json={
            "full_name": "Vikram Kulkarni",
            "farm_name": "Sahyadri Greens",
            "phone": "+91-9876543210",
            "location": "Nashik, Maharashtra",
            "primary_crops": ["Tomatoes", "Onions"],
        },
    )
    assert farmer_resp.status_code == 201
    farmer = farmer_resp.get_json()["farmer"]
    assert farmer["id"] == "FRM-0005"

    dup_farmer = client.post(
        "/api/farmers/register",
        json={
            "full_name": "Duplicate",
            "farm_name": "Farm",
            "phone": "+91-9876543210",
            "location": "Nashik",
        },
    )
    assert dup_farmer.status_code == 409

    buyer_resp = client.post(
        "/api/buyers/register",
        json={
            "full_name": "Meera Nair",
            "buyer_type": "restaurant",
            "organization_name": "Spice Leaf Kitchen",
            "phone": "+91-9811122233",
            "location": "Pune, Maharashtra",
        },
    )
    assert buyer_resp.status_code == 201
    buyer = buyer_resp.get_json()["buyer"]
    assert buyer["id"] == "BUY-0002"
    assert buyer["buyer_type"] == "restaurant"


def test_crop_listings_crud_in_inr(client):
    list_resp = client.get("/api/crops?category=fruits")
    assert list_resp.status_code == 200
    data = list_resp.get_json()
    assert data["currency"] == "INR"
    assert data["count"] == 1
    assert data["crops"][0]["crop_name"] == "Mangoes"
    assert data["crops"][0]["price_display"] == "₹120/kg"

    create_resp = client.post(
        "/api/crops",
        json={
            "farmer_id": "FRM-0001",
            "crop_name": "Basmati Rice",
            "category": "grains",
            "quantity": 10,
            "quantity_unit": "quintal",
            "price_inr": 6500,
            "price_unit": "quintal",
            "location": "Karnal, Haryana",
        },
    )
    assert create_resp.status_code == 201
    crop = create_resp.get_json()["crop"]
    assert crop["price_display"] == "₹6,500/quintal"

    patch_resp = client.patch(f"/api/crops/{crop['id']}", json={"price_inr": 6800})
    assert patch_resp.status_code == 200
    assert patch_resp.get_json()["crop"]["price_display"] == "₹6,800/quintal"


def test_enquiry_negotiation_and_order_flow(client):
    # 1. Buyer submits enquiry
    enq_resp = client.post(
        "/api/enquiries",
        json={
            "crop_id": "CRP-0002",
            "buyer_id": "BUY-0001",
            "requested_quantity": 500,
            "quantity_unit": "kg",
            "proposed_price_inr": 2200,
            "message": "Interested in 5 quintals for weekly store supply.",
        },
    )
    assert enq_resp.status_code == 201
    enquiry = enq_resp.get_json()["enquiry"]
    assert enquiry["proposed_price_display"] == "₹2,200/quintal"

    # 2. Start price negotiation from enquiry
    neg_resp = client.post(
        "/api/negotiations",
        json={
            "crop_id": "CRP-0002",
            "buyer_id": "BUY-0001",
            "enquiry_id": enquiry["id"],
            "quantity": 500,
            "quantity_unit": "kg",
            "offered_price_inr": 2200,
        },
    )
    assert neg_resp.status_code == 201
    neg = neg_resp.get_json()["negotiation"]
    assert neg["status"] == "pending_farmer"

    # 3. Farmer sends counter-offer
    counter_resp = client.post(
        f"/api/negotiations/{neg['id']}/counter",
        json={"actor_role": "farmer", "counter_price_inr": 2300, "note": "Best farm-gate rate."},
    )
    assert counter_resp.status_code == 200
    assert counter_resp.get_json()["negotiation"]["current_price_display"] == "₹2,300/quintal"

    # 4. Buyer accepts counter-offer
    accept_resp = client.post(
        f"/api/negotiations/{neg['id']}/respond",
        json={"actor_role": "buyer", "decision": "accept"},
    )
    assert accept_resp.status_code == 200
    assert accept_resp.get_json()["negotiation"]["agreed_price_inr"] == 2300

    # 5. Create order from accepted negotiation (500 kg = 5 quintals * ₹2,300 = ₹11,500)
    order_resp = client.post(
        "/api/orders",
        json={
            "crop_id": "CRP-0002",
            "buyer_id": "BUY-0001",
            "negotiation_id": neg["id"],
            "quantity": 500,
            "quantity_unit": "kg",
            "delivery_mode": "direct_delivery",
            "delivery_address": "MG Road, Oakridge County",
        },
    )
    assert order_resp.status_code == 201
    order = order_resp.get_json()["order"]
    assert order["status"] == "confirmed"
    assert order["total_amount_inr"] == 11500
    assert order["total_amount_display"] == "₹11,500"

    # 6. Update order lifecycle status
    status_resp = client.patch(f"/api/orders/{order['id']}/status", json={"status": "completed"})
    assert status_resp.status_code == 200
    assert status_resp.get_json()["order"]["status"] == "completed"


def test_login_and_validation_errors(client):
    # Invalid phone rejected
    bad_phone = client.post(
        "/api/farmers/register",
        json={
            "full_name": "Bad Phone",
            "farm_name": "Farm",
            "phone": "123",
            "location": "Pune",
        },
    )
    assert bad_phone.status_code == 400
    assert bad_phone.get_json()["field"] == "phone"

    # Invalid email rejected
    bad_email = client.post(
        "/api/buyers/register",
        json={
            "full_name": "Bad Email",
            "buyer_type": "consumer",
            "phone": "+91-9898989898",
            "location": "Delhi",
            "email": "not-an-email",
        },
    )
    assert bad_email.status_code == 400
    assert bad_email.get_json()["field"] == "email"

    # Demo farmer & buyer login by phone
    farmer_login = client.post("/api/farmers/login", json={"phone": "9000000001"})
    assert farmer_login.status_code == 200
    assert farmer_login.get_json()["farmer"]["id"] == "FRM-0001"

    buyer_login = client.post("/api/buyers/login", json={"phone": "+91-9100000001"})
    assert buyer_login.status_code == 200
    assert buyer_login.get_json()["buyer"]["id"] == "BUY-0001"

    missing_login = client.post("/api/buyers/login", json={"phone": "9999999999"})
    assert missing_login.status_code == 404


def test_order_stock_validation_and_deduction(client):
    # Attempt to order more than available stock (Tomatoes has 450 kg)
    over_order = client.post(
        "/api/orders",
        json={
            "crop_id": "CRP-0001",
            "buyer_id": "BUY-0001",
            "quantity": 600,
            "quantity_unit": "kg",
        },
    )
    assert over_order.status_code == 400
    assert "exceeds available stock" in over_order.get_json()["error"]

    # Place valid order for 100 kg at ₹32/kg = ₹3,200
    valid_order = client.post(
        "/api/orders",
        json={
            "crop_id": "CRP-0001",
            "buyer_id": "BUY-0001",
            "quantity": 100,
            "quantity_unit": "kg",
        },
    )
    assert valid_order.status_code == 201
    assert valid_order.get_json()["order"]["total_amount_display"] == "₹3,200"

    # Confirm remaining stock dropped from 450 kg to 350 kg
    crop_resp = client.get("/api/crops/CRP-0001")
    assert crop_resp.status_code == 200
    assert crop_resp.get_json()["crop"]["quantity"] == 350
