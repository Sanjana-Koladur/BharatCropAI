"""Request payload validators and Indian Rupee (INR) formatting utilities."""

from __future__ import annotations

import re
from typing import Any, Iterable

PHONE_PATTERN = re.compile(r"^\+?[0-9\s\-]{10,16}$")
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class ValidationError(ValueError):
    """Raised when incoming request data fails API validation."""

    def __init__(self, message: str, field: str | None = None) -> None:
        super().__init__(message)
        self.message = message
        self.field = field


def format_inr(amount: float | int) -> str:
    """Format a numeric amount using Indian numbering (e.g., ₹1,500, ₹1,00,000)."""
    rounded = round(float(amount))
    sign = "-" if rounded < 0 else ""
    digits = str(abs(rounded))
    if len(digits) <= 3:
        return f"{sign}₹{digits}"

    last_three = digits[-3:]
    prefix = digits[:-3]
    groups = []
    while len(prefix) > 2:
        groups.append(prefix[-2:])
        prefix = prefix[:-2]
    if prefix:
        groups.append(prefix)
    grouped_prefix = ",".join(reversed(groups))
    return f"{sign}₹{grouped_prefix},{last_three}"


def require_fields(payload: dict[str, Any] | None, fields: Iterable[str]) -> dict[str, Any]:
    """Ensure JSON payload is a dict and all required fields are present and non-empty."""
    if not isinstance(payload, dict):
        raise ValidationError("Request body must be a valid JSON object.")

    for field in fields:
        value = payload.get(field)
        if value is None or (isinstance(value, str) and not value.strip()):
            raise ValidationError(f"Field '{field}' is required.", field=field)
    return payload


def validate_positive_number(value: Any, field: str) -> float:
    """Validate that a field can be parsed as a strictly positive number."""
    try:
        numeric = float(value)
    except (TypeError, ValueError) as exc:
        raise ValidationError(f"Field '{field}' must be a valid number.", field=field) from exc

    if numeric <= 0:
        raise ValidationError(f"Field '{field}' must be greater than zero.", field=field)
    return numeric


def validate_phone(value: Any, field: str = "phone") -> str:
    """Validate that a phone number contains 10 to 15 digits."""
    if not isinstance(value, str) or not value.strip():
        raise ValidationError("Phone number is required.", field=field)
    cleaned = value.strip()
    digits = re.sub(r"\D", "", cleaned)
    if not PHONE_PATTERN.match(cleaned) or len(digits) < 10 or len(digits) > 15:
        raise ValidationError(
            "Please enter a valid phone number (10 to 15 digits).",
            field=field,
        )
    return cleaned


def validate_optional_email(value: Any, field: str = "email") -> str | None:
    """Validate an optional email address if provided."""
    if value is None:
        return None
    if not isinstance(value, str):
        raise ValidationError("Email must be a valid text string.", field=field)
    cleaned = value.strip()
    if not cleaned:
        return None
    if not EMAIL_PATTERN.match(cleaned):
        raise ValidationError("Please enter a valid email address.", field=field)
    return cleaned


def validate_password(value: Any, field: str = "password") -> str:
    """Validate password presence and minimum security length."""
    if not isinstance(value, str) or not value.strip():
        raise ValidationError("Password is required.", field=field)
    if len(value) < 6:
        raise ValidationError("Password must be at least 6 characters long.", field=field)
    if len(value) > 128:
        raise ValidationError("Password must not exceed 128 characters.", field=field)
    return value


def sanitize_user(record: dict[str, Any]) -> dict[str, Any]:
    """Return a copy of a farmer or buyer record without sensitive password_hash."""
    return {k: v for k, v in record.items() if k != "password_hash"}


def validate_choice(value: Any, allowed: set[str], field: str) -> str:
    """Validate that a string field matches one of the allowed choices."""
    if not isinstance(value, str):
        raise ValidationError(f"Field '{field}' must be a string.", field=field)
    normalized = value.strip().lower()
    if normalized not in allowed:
        options = ", ".join(sorted(allowed))
        raise ValidationError(
            f"Field '{field}' must be one of: {options}.",
            field=field,
        )
    return normalized
