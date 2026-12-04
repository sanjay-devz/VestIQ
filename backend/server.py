"""VestIQ backend HTTP server (REST API + static frontend & assets)."""

from __future__ import annotations

import argparse
import base64
import json
import mimetypes
import os
import posixpath
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

import db

ROOT_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = ROOT_DIR / "frontend"
ASSETS_DIR = ROOT_DIR / "assets"
DEV_SQLITE_AUTO = False


def _load_dotenv_file(path: Path) -> None:
    if not path.is_file():
        return
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = value


def _pick_env(*names: str) -> str:
    for name in names:
        val = (os.environ.get(name) or "").strip()
        if val:
            return val
    return ""


def _is_secret_supabase_key(key: str) -> bool:
    if not key:
        return False
    if key.startswith("sb_secret_"):
        return True
    parts = key.split(".")
    if len(parts) == 3:
        try:
            padded = parts[1] + "=" * ((4 - len(parts[1]) % 4) % 4)
            payload = json.loads(base64.urlsafe_b64decode(padded.encode("ascii")).decode("utf-8"))
            if isinstance(payload, dict) and payload.get("role") == "service_role":
                return True
        except Exception:
            pass
    return False


def get_public_runtime_config() -> dict:
    _load_dotenv_file(ROOT_DIR / ".env.local")
    _load_dotenv_file(ROOT_DIR / ".env")

    supabase_url = _pick_env(
        "VESTIQ_SUPABASE_URL",
        "SUPABASE_URL",
        "NEXT_PUBLIC_SUPABASE_URL",
        "VITE_SUPABASE_URL",
    )
    pub_key = _pick_env(
        "VESTIQ_SUPABASE_PUBLISHABLE_KEY",
        "SUPABASE_PUBLISHABLE_KEY",
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
        "VITE_SUPABASE_PUBLISHABLE_KEY",
        "SUPABASE_ANON_KEY",
        "NEXT_PUBLIC_SUPABASE_ANON_KEY",
        "VITE_SUPABASE_ANON_KEY",
    )
    if _is_secret_supabase_key(pub_key):
        pub_key = ""

    auto_dev = DEV_SQLITE_AUTO or os.environ.get("VESTIQ_DEV_LOCAL_SQLITE", "").strip() == "1"
    return {
        "supabaseUrl": supabase_url,
        "supabasePublishableKey": pub_key,
        "devSqliteAvailable": True,
        "devSqliteAutoEnter": auto_dev,
    }


class VestIQHandler(BaseHTTPRequestHandler):
    server_version = "VestIQ/1.0"

    def log_message(self, format: str, *args: object) -> None:
        # Concise request logging
        print(f"[{self.address_string()}] {format % args}")

    def _send_json(self, status: int, body: dict) -> None:
        raw = json.dumps(body).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def _read_json(self) -> dict:
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def _serve_file(self, base_dir: Path, rel_path: str) -> bool:
        clean_rel = posixpath.normpath("/" + unquote(rel_path)).lstrip("/")
        if not clean_rel or clean_rel == ".":
            clean_rel = "index.html"
        target = (base_dir / clean_rel).resolve()
        try:
            target.relative_to(base_dir.resolve())
        except ValueError:
            self.send_error(HTTPStatus.FORBIDDEN, "Access denied")
            return True

        if not target.is_file():
            return False

        mime, _ = mimetypes.guess_type(str(target))
        data = target.read_bytes()
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", mime or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)
        return True

    def do_GET(self) -> None:
        path = urlparse(self.path).path

        if path == "/api/health":
            self._send_json(HTTPStatus.OK, {"ok": True, "app": "VestIQ", "mode": "local-dev"})
            return

        if path == "/api/config":
            self._send_json(HTTPStatus.OK, get_public_runtime_config())
            return

        if path == "/api/workspace":
            self._send_json(HTTPStatus.OK, db.get_workspace())
            return

        if path.startswith("/assets/"):
            if self._serve_file(ASSETS_DIR, path[len("/assets/"):]):
                return
            self.send_error(HTTPStatus.NOT_FOUND, "Asset not found")
            return

        if path.startswith("/frontend/assets/"):
            if self._serve_file(ASSETS_DIR, path[len("/frontend/assets/"):]):
                return
            self.send_error(HTTPStatus.NOT_FOUND, "Asset not found")
            return

        if path.startswith("/frontend/"):
            if self._serve_file(FRONTEND_DIR, path[len("/frontend/"):]):
                return

        rel = "index.html" if path in ("", "/") else path.lstrip("/")
        if self._serve_file(FRONTEND_DIR, rel):
            return

        self.send_error(HTTPStatus.NOT_FOUND, "Not found")

    def do_PUT(self) -> None:
        path = urlparse(self.path).path
        if path == "/api/workspace":
            try:
                payload = self._read_json()
                result = db.save_workspace(payload)
                self._send_json(HTTPStatus.OK, result)
            except (json.JSONDecodeError, ValueError) as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            return
        self.send_error(HTTPStatus.NOT_FOUND, "Endpoint not found")

    def do_PATCH(self) -> None:
        path = urlparse(self.path).path
        if path == "/api/profile":
            try:
                payload = self._read_json()
                result = db.update_profile_settings(payload)
                self._send_json(HTTPStatus.OK, result)
            except (json.JSONDecodeError, ValueError) as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            return
        self.send_error(HTTPStatus.NOT_FOUND, "Endpoint not found")


def main() -> None:
    global DEV_SQLITE_AUTO
    parser = argparse.ArgumentParser(description="Run the VestIQ wardrobe server.")
    parser.add_argument("--host", default="127.0.0.1", help="Host interface to bind")
    parser.add_argument("--port", type=int, default=8000, help="Port to listen on")
    parser.add_argument(
        "--dev-sqlite",
        action="store_true",
        help="Auto-enter development-only local SQLite mode without Supabase auth (localhost only)",
    )
    args = parser.parse_args()
    DEV_SQLITE_AUTO = bool(args.dev_sqlite)

    db.init_db()
    server = ThreadingHTTPServer((args.host, args.port), VestIQHandler)
    print(f"VestIQ server running at http://{args.host}:{args.port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down VestIQ server.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
