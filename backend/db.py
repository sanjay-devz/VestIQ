"""SQLite persistence layer for VestIQ wardrobe manager."""

from __future__ import annotations

import json
import sqlite3
import time
from pathlib import Path
from typing import Any

DATA_DIR = Path(__file__).resolve().parent / "data"
DB_PATH = DATA_DIR / "vestiq.db"

DEFAULT_USER = {
    "name": "Sanjana",
    "role": "Personal Wardrobe",
    "email": "sanjana@vestiq.local",
}

DEFAULT_THEME = {
    "mode": "linen",
    "accent": "sage",
    "dummyFace": "boy",
    "styleMode": "unisex",
}


def get_connection() -> sqlite3.Connection:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with get_connection() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS items (
                id TEXT PRIMARY KEY,
                data TEXT NOT NULL,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS outfits (
                id TEXT PRIMARY KEY,
                date TEXT NOT NULL,
                data TEXT NOT NULL,
                updated_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS collections (
                id TEXT PRIMARY KEY,
                data TEXT NOT NULL,
                created_at INTEGER NOT NULL,
                updated_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
            """
        )


def _get_setting(conn: sqlite3.Connection, key: str, default: dict[str, Any]) -> dict[str, Any]:
    row = conn.execute("SELECT value FROM settings WHERE key = ?", (key,)).fetchone()
    if not row:
        return dict(default)
    try:
        parsed = json.loads(row["value"])
        if isinstance(parsed, dict):
            return {**default, **parsed}
    except json.JSONDecodeError:
        pass
    return dict(default)


def get_workspace() -> dict[str, Any]:
    init_db()
    with get_connection() as conn:
        item_rows = conn.execute("SELECT data FROM items ORDER BY created_at DESC").fetchall()
        outfit_rows = conn.execute("SELECT data FROM outfits ORDER BY date ASC").fetchall()
        collection_rows = conn.execute("SELECT data FROM collections ORDER BY created_at DESC").fetchall()
        items = [json.loads(r["data"]) for r in item_rows]
        outfits = [json.loads(r["data"]) for r in outfit_rows]
        collections = [json.loads(r["data"]) for r in collection_rows]
        user = _get_setting(conn, "user", DEFAULT_USER)
        theme = _get_setting(conn, "theme", DEFAULT_THEME)
        return {"items": items, "outfits": outfits, "collections": collections, "user": user, "theme": theme}


def save_workspace(payload: dict[str, Any]) -> dict[str, Any]:
    init_db()
    now = int(time.time() * 1000)
    items = payload.get("items") if isinstance(payload.get("items"), list) else []
    outfits = payload.get("outfits") if isinstance(payload.get("outfits"), list) else []
    collections = payload.get("collections") if isinstance(payload.get("collections"), list) else None
    user = payload.get("user") if isinstance(payload.get("user"), dict) else None
    theme = payload.get("theme") if isinstance(payload.get("theme"), dict) else None

    with get_connection() as conn:
        conn.execute("DELETE FROM items")
        for item in items:
            if not isinstance(item, dict) or not item.get("id"):
                continue
            created = int(item.get("createdAt") or now)
            updated = int(item.get("updatedAt") or now)
            conn.execute(
                "INSERT INTO items (id, data, created_at, updated_at) VALUES (?, ?, ?, ?)",
                (str(item["id"]), json.dumps(item), created, updated),
            )

        conn.execute("DELETE FROM outfits")
        for outfit in outfits:
            if not isinstance(outfit, dict) or not outfit.get("id"):
                continue
            conn.execute(
                "INSERT INTO outfits (id, date, data, updated_at) VALUES (?, ?, ?, ?)",
                (str(outfit["id"]), str(outfit.get("date") or ""), json.dumps(outfit), now),
            )

        if collections is not None:
            conn.execute("DELETE FROM collections")
            for col in collections:
                if not isinstance(col, dict) or not col.get("id"):
                    continue
                created = int(col.get("createdAt") or now)
                conn.execute(
                    "INSERT INTO collections (id, data, created_at, updated_at) VALUES (?, ?, ?, ?)",
                    (str(col["id"]), json.dumps(col), created, now),
                )

        if user is not None:
            merged_user = {**DEFAULT_USER, **user}
            conn.execute(
                "INSERT OR REPLACE INTO settings (key, value) VALUES ('user', ?)",
                (json.dumps(merged_user),),
            )

        if theme is not None:
            merged_theme = {**DEFAULT_THEME, **theme}
            conn.execute(
                "INSERT OR REPLACE INTO settings (key, value) VALUES ('theme', ?)",
                (json.dumps(merged_theme),),
            )

    return {"ok": True}


def update_profile_settings(payload: dict[str, Any]) -> dict[str, Any]:
    init_db()
    with get_connection() as conn:
        if isinstance(payload.get("user"), dict):
            current_user = _get_setting(conn, "user", DEFAULT_USER)
            merged_user = {**current_user, **payload["user"]}
            conn.execute(
                "INSERT OR REPLACE INTO settings (key, value) VALUES ('user', ?)",
                (json.dumps(merged_user),),
            )
        if isinstance(payload.get("theme"), dict):
            current_theme = _get_setting(conn, "theme", DEFAULT_THEME)
            merged_theme = {**current_theme, **payload["theme"]}
            conn.execute(
                "INSERT OR REPLACE INTO settings (key, value) VALUES ('theme', ?)",
                (json.dumps(merged_theme),),
            )
        return {
            "ok": True,
            "user": _get_setting(conn, "user", DEFAULT_USER),
            "theme": _get_setting(conn, "theme", DEFAULT_THEME),
        }
