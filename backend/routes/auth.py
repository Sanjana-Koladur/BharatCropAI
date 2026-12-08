"""Session authentication helpers for Farm to Fork."""

from flask import Blueprint, jsonify, session

from backend.extensions import store
from backend.schemas import sanitize_user

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.get("/session")
def get_current_session():
    """Return the currently authenticated farmer or buyer from Flask session."""
    user_id = session.get("user_id")
    role = session.get("role")

    if role == "farmer" and user_id in store.farmers:
        return (
            jsonify(
                {
                    "authenticated": True,
                    "role": "farmer",
                    "user": sanitize_user(store.farmers[user_id]),
                }
            ),
            200,
        )

    if role == "buyer" and user_id in store.buyers:
        return (
            jsonify(
                {
                    "authenticated": True,
                    "role": "buyer",
                    "user": sanitize_user(store.buyers[user_id]),
                }
            ),
            200,
        )

    session.clear()
    return jsonify({"authenticated": False, "role": None, "user": None}), 200


@auth_bp.post("/logout")
def logout_user():
    """Clear the authenticated Flask session."""
    session.clear()
    return jsonify({"message": "Signed out successfully."}), 200
