"""Healthcheck and API directory endpoints for Farm to Fork Phase 2."""

from flask import Blueprint, current_app, jsonify

health_bp = Blueprint("health", __name__, url_prefix="/api")


@health_bp.get("/health")
def health_check():
    """Return Phase 2 server health status without database or external API checks."""
    return (
        jsonify(
            {
                "status": "ok",
                "service": "farm-to-fork-backend",
                "phase": current_app.config["PHASE"],
                "currency": current_app.config["DEFAULT_CURRENCY"],
                "storage": "in_memory_phase2",
                "database_integrated": False,
                "external_apis_integrated": False,
            }
        ),
        200,
    )


@health_bp.get("")
@health_bp.get("/")
def api_index():
    """List available Phase 2 API route groups."""
    return (
        jsonify(
            {
                "name": "Farm to Fork API",
                "phase": current_app.config["PHASE"],
                "currency": "INR",
                "routes": {
                    "health": "/api/health",
                    "auth": "/api/auth/session",
                    "farmers": "/api/farmers",
                    "buyers": "/api/buyers",
                    "crops": "/api/crops",
                    "enquiries": "/api/enquiries",
                    "negotiations": "/api/negotiations",
                    "orders": "/api/orders",
                },
            }
        ),
        200,
    )
