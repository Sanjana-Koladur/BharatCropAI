"""In-memory data store for Phase 2 Farm to Fork prototype.

No database or external APIs are connected in Phase 2. This module holds
in-memory collections and illustrative INR demonstration listings that will be
replaced by persistent database models in Phase 3.
"""

from datetime import datetime, timezone
from threading import Lock
from typing import Any

from werkzeug.security import generate_password_hash

from backend.schemas.validators import format_inr


def utc_now_iso() -> str:
    """Return an ISO-8601 UTC timestamp string."""
    return datetime.now(timezone.utc).isoformat()


class InMemoryStore:
    """Thread-safe in-memory repository for Phase 2 API routes."""

    def __init__(self) -> None:
        self._lock = Lock()
        self.reset()

    def reset(self) -> None:
        """Reset all collections to initial Phase 2 demonstration state."""
        with self._lock:
            self._counters: dict[str, int] = {
                "farmer": 4,
                "buyer": 1,
                "crop": 4,
                "enquiry": 0,
                "negotiation": 0,
                "order": 0,
            }

            demo_farmer_hash = generate_password_hash("Farmer@123")
            demo_buyer_hash = generate_password_hash("Buyer@123")

            self.farmers: dict[str, dict[str, Any]] = {
                "FRM-0001": {
                    "id": "FRM-0001",
                    "role": "farmer",
                    "full_name": "Ramesh Patel",
                    "farm_name": "Greenfield Valley Farm",
                    "phone": "+91-9000000001",
                    "location": "Greenfield Valley",
                    "primary_crops": ["Tomatoes"],
                    "password_hash": demo_farmer_hash,
                    "is_demo": True,
                    "created_at": "2026-12-07T00:00:00+00:00",
                },
                "FRM-0002": {
                    "id": "FRM-0002",
                    "role": "farmer",
                    "full_name": "Sunita Deshmukh",
                    "farm_name": "Oakridge Harvest Co.",
                    "phone": "+91-9000000002",
                    "location": "Oakridge County",
                    "primary_crops": ["Onions"],
                    "password_hash": demo_farmer_hash,
                    "is_demo": True,
                    "created_at": "2026-12-07T00:00:00+00:00",
                },
                "FRM-0003": {
                    "id": "FRM-0003",
                    "role": "farmer",
                    "full_name": "Harpreet Singh",
                    "farm_name": "Riverbend Plains Produce",
                    "phone": "+91-9000000003",
                    "location": "Riverbend Plains",
                    "primary_crops": ["Potatoes"],
                    "password_hash": demo_farmer_hash,
                    "is_demo": True,
                    "created_at": "2026-12-07T00:00:00+00:00",
                },
                "FRM-0004": {
                    "id": "FRM-0004",
                    "role": "farmer",
                    "full_name": "Lakshmi Rao",
                    "farm_name": "Suncrest Orchards",
                    "phone": "+91-9000000004",
                    "location": "Suncrest Orchards",
                    "primary_crops": ["Mangoes"],
                    "password_hash": demo_farmer_hash,
                    "is_demo": True,
                    "created_at": "2026-12-07T00:00:00+00:00",
                },
            }

            self.buyers: dict[str, dict[str, Any]] = {
                "BUY-0001": {
                    "id": "BUY-0001",
                    "role": "buyer",
                    "full_name": "Ananya Verma",
                    "buyer_type": "retailer",
                    "organization_name": "FreshBasket Grocers (Demo)",
                    "phone": "+91-9100000001",
                    "location": "Oakridge County",
                    "password_hash": demo_buyer_hash,
                    "is_demo": True,
                    "created_at": "2026-12-07T00:00:00+00:00",
                }
            }

            self.crops: dict[str, dict[str, Any]] = {
                "CRP-0001": {
                    "id": "CRP-0001",
                    "farmer_id": "FRM-0001",
                    "farmer_name": "Ramesh Patel",
                    "crop_name": "Tomatoes",
                    "category": "vegetables",
                    "location": "Greenfield Valley",
                    "quantity": 450,
                    "quantity_unit": "kg",
                    "price_inr": 32,
                    "price_unit": "kg",
                    "price_display": f"{format_inr(32)}/kg",
                    "currency": "INR",
                    "image": "images/crop-tomatoes.svg",
                    "status": "available",
                    "description": "Sample vine-ripened tomatoes listing (Phase 2 demonstration data).",
                    "is_demo": True,
                    "created_at": "2026-12-07T00:00:00+00:00",
                },
                "CRP-0002": {
                    "id": "CRP-0002",
                    "farmer_id": "FRM-0002",
                    "farmer_name": "Sunita Deshmukh",
                    "crop_name": "Onions",
                    "category": "vegetables",
                    "location": "Oakridge County",
                    "quantity": 1200,
                    "quantity_unit": "kg",
                    "price_inr": 2400,
                    "price_unit": "quintal",
                    "price_display": f"{format_inr(2400)}/quintal",
                    "currency": "INR",
                    "image": "images/crop-onions.svg",
                    "status": "available",
                    "description": "Sample cured red and golden onions listing (Phase 2 demonstration data).",
                    "is_demo": True,
                    "created_at": "2026-12-07T00:00:00+00:00",
                },
                "CRP-0003": {
                    "id": "CRP-0003",
                    "farmer_id": "FRM-0003",
                    "farmer_name": "Harpreet Singh",
                    "crop_name": "Potatoes",
                    "category": "vegetables",
                    "location": "Riverbend Plains",
                    "quantity": 2000,
                    "quantity_unit": "kg",
                    "price_inr": 1800,
                    "price_unit": "quintal",
                    "price_display": f"{format_inr(1800)}/quintal",
                    "currency": "INR",
                    "image": "images/crop-potatoes.svg",
                    "status": "available",
                    "description": "Sample bulk harvest potatoes listing (Phase 2 demonstration data).",
                    "is_demo": True,
                    "created_at": "2026-12-07T00:00:00+00:00",
                },
                "CRP-0004": {
                    "id": "CRP-0004",
                    "farmer_id": "FRM-0004",
                    "farmer_name": "Lakshmi Rao",
                    "crop_name": "Mangoes",
                    "category": "fruits",
                    "location": "Suncrest Orchards",
                    "quantity": 320,
                    "quantity_unit": "kg",
                    "price_inr": 120,
                    "price_unit": "kg",
                    "price_display": f"{format_inr(120)}/kg",
                    "currency": "INR",
                    "image": "images/crop-mangoes.svg",
                    "status": "available",
                    "description": "Sample seasonal orchard mangoes listing (Phase 2 demonstration data).",
                    "is_demo": True,
                    "created_at": "2026-12-07T00:00:00+00:00",
                },
            }

            self.enquiries: dict[str, dict[str, Any]] = {}
            self.negotiations: dict[str, dict[str, Any]] = {}
            self.orders: dict[str, dict[str, Any]] = {}

    def next_id(self, entity: str, prefix: str) -> str:
        """Generate a sequential readable ID such as FRM-0005."""
        with self._lock:
            self._counters[entity] += 1
            return f"{prefix}-{self._counters[entity]:04d}"
