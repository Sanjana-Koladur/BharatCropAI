"""Application configuration for Farm to Fork Phase 2 backend."""

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


class BaseConfig:
    """Shared base configuration (no database or external API integration in Phase 2)."""

    SECRET_KEY = os.environ.get("FLASK_SECRET_KEY", "dev-phase2-local-secret")
    JSON_SORT_KEYS = False
    FRONTEND_DIR = str(BASE_DIR)
    DEFAULT_CURRENCY = "INR"
    DEFAULT_LOCALE = "en-IN"
    PHASE = "Phase 2 - Backend Server & Routes (In-Memory Prototype)"
    TESTING = False
    DEBUG = False


class DevelopmentConfig(BaseConfig):
    """Local development configuration."""

    DEBUG = True


class TestingConfig(BaseConfig):
    """Automated test configuration."""

    TESTING = True


class ProductionConfig(BaseConfig):
    """Production placeholder configuration (requires Phase 3+ DB & secret setup)."""

    DEBUG = False


CONFIG_MAP = {
    "development": DevelopmentConfig,
    "testing": TestingConfig,
    "production": ProductionConfig,
}
