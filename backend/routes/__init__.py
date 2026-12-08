"""Blueprint registration for Farm to Fork Phase 2 API."""

from flask import Flask

from backend.routes.auth import auth_bp
from backend.routes.buyers import buyers_bp
from backend.routes.crops import crops_bp
from backend.routes.enquiries import enquiries_bp
from backend.routes.farmers import farmers_bp
from backend.routes.health import health_bp
from backend.routes.negotiations import negotiations_bp
from backend.routes.orders import orders_bp


def register_blueprints(app: Flask) -> None:
    """Register all Phase 2 API blueprints on the Flask application."""
    app.register_blueprint(health_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(farmers_bp)
    app.register_blueprint(buyers_bp)
    app.register_blueprint(crops_bp)
    app.register_blueprint(enquiries_bp)
    app.register_blueprint(negotiations_bp)
    app.register_blueprint(orders_bp)
