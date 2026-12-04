"""Verification checks for VestIQ Supabase migration, Vercel build config, and local dev server."""

import base64
import json
import os
import sys
import tempfile
import threading
import urllib.request
from http.server import ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "backend"))

import db
import server


def check_vercel_and_migration() -> None:
    vercel_cfg = json.loads((ROOT / "vercel.json").read_text(encoding="utf-8"))
    assert vercel_cfg.get("buildCommand") == "node scripts/build-config.mjs", f"Unexpected buildCommand: {vercel_cfg}"
    rewrites = vercel_cfg.get("rewrites", [])
    assert any(r.get("source") == "/" and r.get("destination") == "/frontend/index.html" for r in rewrites)

    build_script = (ROOT / "scripts" / "build-config.mjs").read_text(encoding="utf-8")
    assert "SUPABASE_SERVICE_ROLE_KEY" not in build_script or "sb_secret_" in build_script
    assert "service_role" in build_script and "process.exit(1)" in build_script

    sql = (ROOT / "supabase" / "migrations" / "001_wardrobe_workspaces.sql").read_text(encoding="utf-8").lower()
    assert "create table if not exists public.wardrobe_workspaces" in sql
    assert "enable row level security" in sql
    assert "revoke all on table public.wardrobe_workspaces from anon" in sql
    assert "grant select, insert, update, delete on table public.wardrobe_workspaces to authenticated" in sql
    for verb in ("for select", "for insert", "for update", "for delete"):
        assert verb in sql, f"Missing RLS policy {verb}"
    assert sql.count("auth.uid() = user_id") >= 4, "Each RLS policy must check auth.uid() = user_id"
    print("PASS: vercel.json, build-config.mjs guardrails, and 001_wardrobe_workspaces.sql RLS policies")


def check_server_config_and_routes() -> None:
    # Make a fake service_role JWT to verify server strips secret keys from /api/config
    payload_b64 = base64.urlsafe_b64encode(b'{"role":"service_role"}').decode("ascii").rstrip("=")
    fake_service_jwt = f"hdr.{payload_b64}.sig"

    orig_env = os.environ.copy()
    try:
        with tempfile.TemporaryDirectory() as tmpdir:
            db.DB_PATH = Path(tmpdir) / "test_vestiq.db"
            db.init_db()

            httpd = ThreadingHTTPServer(("127.0.0.1", 0), server.VestIQHandler)
            port = httpd.server_address[1]
            t = threading.Thread(target=httpd.serve_forever, daemon=True)
            t.start()
            base = f"http://127.0.0.1:{port}"
            try:
                # 1. With publishable key configured
                os.environ["SUPABASE_URL"] = "https://abc.supabase.co"
                os.environ["SUPABASE_PUBLISHABLE_KEY"] = "sb_publishable_12345"
                with urllib.request.urlopen(f"{base}/api/config", timeout=5) as resp:
                    assert resp.status == 200
                    cfg = json.loads(resp.read().decode("utf-8"))
                    assert cfg["supabaseUrl"] == "https://abc.supabase.co"
                    assert cfg["supabasePublishableKey"] == "sb_publishable_12345"
                    assert cfg["devSqliteAvailable"] is True

                # 2. If someone mistakenly sets a service_role JWT in SUPABASE_PUBLISHABLE_KEY, server blocks it
                os.environ["SUPABASE_PUBLISHABLE_KEY"] = fake_service_jwt
                with urllib.request.urlopen(f"{base}/api/config", timeout=5) as resp:
                    cfg = json.loads(resp.read().decode("utf-8"))
                    assert cfg["supabasePublishableKey"] == "", f"Secret key leaked: {cfg}"

                # 3. Frontend assets & HTML serve with no-store
                for path in ("/", "/frontend/js/auth.js", "/frontend/js/cloud-store.js", "/frontend/js/app.js", "/frontend/js/env-config.js"):
                    with urllib.request.urlopen(f"{base}{path}", timeout=5) as resp:
                        assert resp.status == 200
                        assert resp.headers.get("Cache-Control") == "no-store"

                # 4. Dev SQLite workspace persistence
                payload = {
                    "items": [{"id": "dev-1", "name": "Dev Shirt", "category": "tops"}],
                    "outfits": [],
                    "collections": [],
                }
                req = urllib.request.Request(
                    f"{base}/api/workspace",
                    data=json.dumps(payload).encode("utf-8"),
                    headers={"Content-Type": "application/json"},
                    method="PUT",
                )
                with urllib.request.urlopen(req, timeout=5) as resp:
                    assert resp.status == 200
                with urllib.request.urlopen(f"{base}/api/workspace", timeout=5) as resp:
                    ws = json.loads(resp.read().decode("utf-8"))
                    assert len(ws["items"]) == 1 and ws["items"][0]["name"] == "Dev Shirt"
            finally:
                httpd.shutdown()
                httpd.server_close()
    finally:
        os.environ.clear()
        os.environ.update(orig_env)

    print("PASS: /api/config key safety, static asset serving, and isolated dev SQLite persistence")


if __name__ == "__main__":
    check_vercel_and_migration()
    check_server_config_and_routes()
    print("ALL SERVER & CONFIG TESTS PASSED!")
