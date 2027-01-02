"""
Local preview & API test server for The Peace Holidays (mirrors Vercel api/*.mjs locally).
Usage: python server.py -> http://127.0.0.1:8080/
"""

import cgi
import hashlib
import http.cookies
import http.server
import json
import mimetypes
import os
import re
import secrets
import socketserver
import urllib.parse
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(ROOT, "data")
UPLOADS_DIR = os.path.join(ROOT, "uploads")
SESSIONS = set()


def read_store(name, default=None):
    path = os.path.join(DATA_DIR, f"{name}.json")
    if not os.path.exists(path):
        return [] if default is None else default
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def write_store(name, data):
    os.makedirs(DATA_DIR, exist_ok=True)
    path = os.path.join(DATA_DIR, f"{name}.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


def hash_pw(pw, salt=None):
    salt = salt or secrets.token_hex(16)
    dk = hashlib.scrypt(pw.encode("utf-8"), salt=salt.encode("utf-8"), n=16384, r=8, p=1)
    return f"scrypt${salt}${dk.hex()}"


def verify_pw(pw, stored):
    if not stored or not stored.startswith("scrypt$"):
        return False
    _, salt, _ = stored.split("$", 2)
    return secrets.compare_digest(hash_pw(pw, salt), stored)


def parse_embed(raw_url):
    raw = (raw_url or "").strip()
    if not raw:
        return None
    u = urllib.parse.urlparse(raw)
    host = u.netloc.lower().removeprefix("www.")
    qs = urllib.parse.parse_qs(u.query)
    if host in ("youtube.com", "m.youtube.com", "youtube-nocookie.com"):
        vid = (qs.get("v") or [""])[0]
        if not vid and u.path.startswith("/shorts/"):
            vid = u.path.split("/shorts/")[1].split("/")[0]
        if not vid and u.path.startswith("/embed/"):
            vid = u.path.split("/embed/")[1].split("/")[0]
        if vid and re.match(r"^[a-zA-Z0-9_-]{6,20}$", vid):
            return {"sourceType": "youtube", "embedUrl": f"https://www.youtube-nocookie.com/embed/{vid}?rel=0"}
    if host == "youtu.be":
        vid = u.path.lstrip("/").split("/")[0]
        if vid and re.match(r"^[a-zA-Z0-9_-]{6,20}$", vid):
            return {"sourceType": "youtube", "embedUrl": f"https://www.youtube-nocookie.com/embed/{vid}?rel=0"}
    if host in ("vimeo.com", "player.vimeo.com"):
        segs = [s for s in u.path.split("/") if s]
        vid = segs[-1] if segs else ""
        if vid and re.match(r"^\d{5,15}$", vid):
            return {"sourceType": "vimeo", "embedUrl": f"https://player.vimeo.com/video/{vid}"}
    return None


class TPHHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def send_json(self, payload, status=200, extra_headers=None):
        body = json.dumps(payload, ensure_ascii=False, indent=2).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        if extra_headers:
            for k, v in extra_headers:
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        length = int(self.headers.get("Content-Length", "0") or "0")
        raw = self.rfile.read(length) if length > 0 else b"{}"
        try:
            return json.loads(raw.decode("utf-8"))
        except Exception:
            return {}

    def get_session_id(self):
        c = http.cookies.SimpleCookie(self.headers.get("Cookie", ""))
        m = c.get("tph_local_session")
        return m.value if m else None

    def is_authed(self):
        sid = self.get_session_id()
        return bool(sid and sid in SESSIONS)

    def is_configured(self):
        cfg = read_store("admin-config", {})
        return isinstance(cfg, dict) and bool(cfg.get("pyPasswordHash"))

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path.startswith("/data/") and parsed.path.endswith(".json"):
            if os.path.basename(parsed.path) in ("admin-config.json", "enquiries.json"):
                self.send_json({"error": "Forbidden"}, 403)
                return

        if parsed.path == "/api/auth":
            self.send_json({"configured": self.is_configured(), "authenticated": self.is_authed(), "envManaged": False})
            return

        if parsed.path == "/api/content":
            qs = urllib.parse.parse_qs(parsed.query)
            store = (qs.get("store") or [""])[0]
            if store not in ("company", "destinations", "packages", "visas", "videos", "banners"):
                self.send_json({"error": "Invalid content store."}, 400)
                return
            data = read_store(store, [])
            include_all = (qs.get("scope") or [""])[0] == "all" and self.is_authed()
            if store == "videos" and not include_all and isinstance(data, list):
                data = [v for v in data if v.get("published")]
            if store == "banners" and not include_all and isinstance(data, list):
                data = [b for b in data if b.get("active")]
            self.send_json({"store": store, "data": data})
            return

        if parsed.path == "/api/enquiries":
            if not self.is_authed():
                self.send_json({"error": "Admin authentication required."}, 401)
                return
            self.send_json({"enquiries": read_store("enquiries", [])})
            return

        if parsed.path == "/api/reviews":
            qs = urllib.parse.parse_qs(parsed.query)
            items = read_store("reviews", [])
            include_all = (qs.get("scope") or [""])[0] == "all" and self.is_authed()
            if not include_all:
                items = [r for r in items if r.get("status") == "published"]
            self.send_json({"reviews": items})
            return

        if not parsed.path.startswith("/api/"):
            rel = parsed.path.lstrip("/")
            if rel and not os.path.exists(os.path.join(ROOT, rel)):
                # Support clean URLs like /visa -> visa.html
                clean_html = os.path.join(ROOT, rel + ".html")
                if os.path.exists(clean_html):
                    self.path = "/" + rel + ".html"
                else:
                    not_found_path = os.path.join(ROOT, "404.html")
                    if os.path.exists(not_found_path):
                        with open(not_found_path, "rb") as nf:
                            body = nf.read()
                        self.send_response(404)
                        self.send_header("Content-Type", "text/html; charset=utf-8")
                        self.send_header("Content-Length", str(len(body)))
                        self.end_headers()
                        self.wfile.write(body)
                        return

        super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)

        if parsed.path == "/api/auth":
            body = self.read_json()
            mode = body.get("mode", "login")
            pw = str(body.get("password", ""))
            if mode == "setup":
                if self.is_configured():
                    self.send_json({"error": "Admin password already configured."}, 409)
                    return
                if len(pw) < 8:
                    self.send_json({"error": "Choose an admin passphrase of at least 8 characters."}, 400)
                    return
                write_store("admin-config", {"pyPasswordHash": hash_pw(pw), "updatedAt": datetime.now(timezone.utc).isoformat()})
                sid = secrets.token_hex(24)
                SESSIONS.add(sid)
                self.send_json({"configured": True, "authenticated": True}, 201, [("Set-Cookie", f"tph_local_session={sid}; Path=/; HttpOnly; SameSite=Lax")])
                return
            if mode == "change-password":
                if not self.is_authed():
                    self.send_json({"error": "Admin authentication required."}, 401)
                    return
                npw = str(body.get("newPassword", ""))
                if len(npw) < 8:
                    self.send_json({"error": "New password must be at least 8 characters."}, 400)
                    return
                write_store("admin-config", {"pyPasswordHash": hash_pw(npw), "updatedAt": datetime.now(timezone.utc).isoformat()})
                self.send_json({"updated": True})
                return
            cfg = read_store("admin-config", {})
            if not verify_pw(pw, cfg.get("pyPasswordHash", "")):
                self.send_json({"error": "Incorrect admin passphrase."}, 401)
                return
            sid = secrets.token_hex(24)
            SESSIONS.add(sid)
            self.send_json({"configured": True, "authenticated": True}, 200, [("Set-Cookie", f"tph_local_session={sid}; Path=/; HttpOnly; SameSite=Lax")])
            return

        if parsed.path == "/api/content":
            if not self.is_authed():
                self.send_json({"error": "Admin authentication required."}, 401)
                return
            qs = urllib.parse.parse_qs(parsed.query)
            store = (qs.get("store") or [""])[0]
            body = self.read_json()
            if "data" not in body:
                self.send_json({"error": "Missing data payload."}, 400)
                return
            payload = body["data"]
            if store == "videos" and isinstance(payload, list):
                for v in payload:
                    if v.get("sourceType") == "embed" and v.get("embedInput"):
                        res = parse_embed(v["embedInput"])
                        if res:
                            v["sourceType"] = res["sourceType"]
                            v["embedUrl"] = res["embedUrl"]
            write_store(store, payload)
            self.send_json({"store": store, "data": payload, "saved": True})
            return

        if parsed.path == "/api/enquiries":
            body = self.read_json()
            name = str(body.get("customerName", "")).strip()
            phone = str(body.get("phone", "")).strip()
            email = str(body.get("email", "")).strip()
            if len(name) < 2 or len(re.sub(r"[^0-9+]", "", phone)) < 7 or "@" not in email:
                self.send_json({"error": "Please enter valid name, phone, and email."}, 400)
                return
            now = datetime.now(timezone.utc).isoformat()
            rec = {
                "id": secrets.token_hex(8),
                "referenceCode": f"TPH-{datetime.now().strftime('%y%m%d')}-{secrets.token_hex(2).upper()}",
                "createdAt": now,
                "updatedAt": now,
                "status": "new",
                "source": str(body.get("source", "custom-trip-planner"))[:40],
                "customerName": name[:120],
                "phone": phone[:40],
                "email": email[:160],
                "destination": str(body.get("destination", ""))[:160],
                "travelDates": str(body.get("travelDates", ""))[:120],
                "adults": int(body.get("adults") or 2),
                "children": int(body.get("children") or 0),
                "rooms": int(body.get("rooms") or 1),
                "budgetRange": str(body.get("budgetRange", ""))[:100],
                "travelType": str(body.get("travelType", ""))[:80],
                "serviceCategory": str(body.get("serviceCategory", ""))[:80],
                "packageSlug": str(body.get("packageSlug", ""))[:100],
                "visaCountry": str(body.get("visaCountry", ""))[:100],
                "visaType": str(body.get("visaType", ""))[:80],
                "notes": str(body.get("notes", ""))[:2000],
            }
            items = read_store("enquiries", [])
            items.insert(0, rec)
            write_store("enquiries", items)
            self.send_json({
                "enquiry": rec,
                "savedToDb": True,
                "notifications": {"emailSent": False, "webhookSent": False, "configured": False},
            }, 201)
            return

        if parsed.path == "/api/reviews":
            body = self.read_json()
            name = str(body.get("customerName", "")).strip()
            dest = str(body.get("destination", "")).strip()
            quote = str(body.get("quote", "")).strip()
            if len(name) < 2 or len(dest) < 2 or len(quote) < 10:
                self.send_json({"error": "Please enter name, destination, and review text."}, 400)
                return
            is_admin = self.is_authed()
            src_type = str(body.get("sourceType", "text"))
            embed_url = ""
            if body.get("embedUrl"):
                parsed_emb = parse_embed(body["embedUrl"])
                if parsed_emb:
                    src_type = parsed_emb["sourceType"]
                    embed_url = parsed_emb["embedUrl"]
            rec = {
                "id": f"rev-{secrets.token_hex(4)}",
                "referenceCode": f"REV-{datetime.now().strftime('%y%m%d')}-{secrets.token_hex(2).upper()}",
                "customerName": name[:100],
                "destination": dest[:120],
                "tripType": str(body.get("tripType", "Holiday Package"))[:80],
                "rating": max(1, min(5, int(body.get("rating") or 5))),
                "headline": str(body.get("headline") or f"{dest} Experience")[:160],
                "quote": quote[:1500],
                "sourceType": src_type,
                "mp4Url": str(body.get("mp4Url", ""))[:300],
                "webmUrl": str(body.get("webmUrl", ""))[:300],
                "embedUrl": embed_url,
                "posterUrl": str(body.get("posterUrl") or "assets/images/hero/hero-serenity.jpg")[:300],
                "verifiedSource": "Published by The Peace Holidays Admin" if is_admin else "Client Review Submission",
                "status": body.get("status", "published") if is_admin else "pending",
                "featured": bool(body.get("featured")) if is_admin else False,
                "createdAt": datetime.now(timezone.utc).isoformat(),
            }
            items = read_store("reviews", [])
            items.insert(0, rec)
            write_store("reviews", items)
            self.send_json({"review": rec}, 201)
            return

        if parsed.path == "/api/upload":
            ct = self.headers.get("Content-Type", "")
            if "application/json" in ct:
                body = self.read_json()
                purpose = body.get("purpose", "admin")
                if purpose != "review" and not self.is_authed():
                    self.send_json({"error": "Admin authentication required."}, 401)
                    return
                self.send_json({"mode": "local"})
                return
            form = cgi.FieldStorage(
                fp=self.rfile,
                headers=self.headers,
                environ={"REQUEST_METHOD": "POST", "CONTENT_TYPE": ct},
            )
            purpose = form.getvalue("purpose", "admin")
            if purpose != "review" and not self.is_authed():
                self.send_json({"error": "Admin authentication required."}, 401)
                return
            out = {}
            for field in ("video", "webm", "poster"):
                if field in form and form[field].filename:
                    item = form[field]
                    ext = os.path.splitext(item.filename)[1].lower().lstrip(".")
                    folder = "reviews" if purpose == "review" else ("posters" if field == "poster" else "videos")
                    sub = os.path.join(UPLOADS_DIR, folder)
                    os.makedirs(sub, exist_ok=True)
                    safe_base = re.sub(r"[^a-z0-9-_]+", "-", os.path.splitext(item.filename)[0].lower()).strip("-") or "media"
                    fname = f"{safe_base}-{secrets.token_hex(4)}.{ext}"
                    with open(os.path.join(sub, fname), "wb") as f:
                        f.write(item.file.read())
                    rel = f"uploads/{folder}/{fname}"
                    if field == "poster":
                        out["posterUrl"] = rel
                    elif ext == "webm":
                        out["webmUrl"] = rel
                    else:
                        out["mp4Url"] = rel
            if not out:
                self.send_json({"error": "Select a file to upload."}, 400)
                return
            self.send_json(out, 201)
            return

        self.send_json({"error": "Not found"}, 404)

    def do_PUT(self):
        self.do_POST()

    def do_PATCH(self):
        parsed = urllib.parse.urlparse(self.path)
        if not self.is_authed():
            self.send_json({"error": "Admin authentication required."}, 401)
            return
        body = self.read_json()
        if parsed.path == "/api/enquiries":
            items = read_store("enquiries", [])
            for i in items:
                if i.get("id") == body.get("id"):
                    i["status"] = body.get("status", i.get("status"))
                    i["updatedAt"] = datetime.now(timezone.utc).isoformat()
                    write_store("enquiries", items)
                    self.send_json({"enquiry": i})
                    return
            self.send_json({"error": "Not found"}, 404)
            return
        if parsed.path == "/api/reviews":
            items = read_store("reviews", [])
            for r in items:
                if r.get("id") == body.get("id"):
                    for k in ("status", "featured", "customerName", "destination", "headline", "quote", "rating"):
                        if k in body:
                            r[k] = body[k]
                    write_store("reviews", items)
                    self.send_json({"review": r})
                    return
            self.send_json({"error": "Not found"}, 404)
            return
        self.send_json({"error": "Not found"}, 404)

    def do_DELETE(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/api/auth":
            sid = self.get_session_id()
            if sid in SESSIONS:
                SESSIONS.discard(sid)
            self.send_json({"authenticated": False}, 200, [("Set-Cookie", "tph_local_session=; Path=/; Max-Age=0")])
            return
        if not self.is_authed():
            self.send_json({"error": "Admin authentication required."}, 401)
            return
        qs = urllib.parse.parse_qs(parsed.query)
        target_id = (qs.get("id") or [""])[0]
        if parsed.path == "/api/enquiries":
            items = [i for i in read_store("enquiries", []) if i.get("id") != target_id]
            write_store("enquiries", items)
            self.send_json({"deleted": True})
            return
        if parsed.path == "/api/reviews":
            items = [r for r in read_store("reviews", []) if r.get("id") != target_id]
            write_store("reviews", items)
            self.send_json({"deleted": True})
            return
        self.send_json({"error": "Not found"}, 404)


if __name__ == "__main__":
    mimetypes.add_type("video/mp4", ".mp4")
    mimetypes.add_type("video/mp4", ".mov")
    mimetypes.add_type("video/webm", ".webm")
    port = int(os.environ.get("PORT", "8080"))
    with socketserver.ThreadingTCPServer(("127.0.0.1", port), TPHHandler) as httpd:
        print(f"The Peace Holidays preview server running at http://127.0.0.1:{port}/")
        httpd.serve_forever()
