"""Vercel Python runtime entry point when backend/ is the project root."""

from app.main import app

__all__ = ["app"]
