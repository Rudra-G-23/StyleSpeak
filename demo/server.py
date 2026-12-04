"""Local voice shopping demo server."""

from __future__ import annotations

import argparse
import json
import re
from collections import Counter
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

ROOT = Path(__file__).resolve().parents[1]
STATIC = Path(__file__).resolve().parent
DATA = ROOT / "data" / "demo"
CATALOG = DATA / "catalog.json"
COLORS = (
    "black",
    "white",
    "blue",
    "navy",
    "red",
    "green",
    "pink",
    "grey",
    "gray",
    "brown",
    "beige",
    "yellow",
    "orange",
    "purple",
    "khaki",
    "olive",
    "silver",
    "gold",
    "multicolor",
)
CATEGORIES = {
    "t-shirt": "Men T-Shirts & Polos",
    "t-shirts": "Men T-Shirts & Polos",
    "polo": "Men T-Shirts & Polos",
    "polos": "Men T-Shirts & Polos",
    "dress": "Women Dresses",
    "dresses": "Women Dresses",
    "shirt": "Shirts",
    "shirts": "Shirts",
    "jacket": "Jackets",
    "jackets": "Jackets",
    "jean": "Jeans",
    "jeans": "Jeans",
    "coat": "Coats",
    "coats": "Coats",
    "sportswear": "Sportswear",
    "activewear": "Sportswear",
    "streetwear": "Streetwear",
}
CATEGORY_LABELS = {
    "Women Dresses": "dresses",
    "Men T-Shirts & Polos": "T-shirts and polos",
    "Shirts": "shirts",
    "Jackets": "jackets",
    "Jeans": "jeans",
    "Coats": "coats",
    "Sportswear": "sportswear",
    "Streetwear": "streetwear",
}
PRODUCTS = json.loads(CATALOG.read_text(encoding="utf-8")) if CATALOG.exists() else []


def extract(text: str) -> dict:
    """Extract explicit shopping constraints from a short utterance."""
    lower = text.lower()
    found: dict = {}
    for word, category in CATEGORIES.items():
        if re.search(rf"\b{re.escape(word)}\b", lower):
            found["category"] = category
            break
    for color in COLORS:
        if re.search(rf"\b{color}\b", lower):
            found["color"] = "grey" if color == "gray" else color
            break
    price = re.search(
        r"(?:under|below|less than|up to|max(?:imum)?|within)\s*"
        r"(\$|€|usd\b|eur\b|dollars?\b|euros?\b)?\s*(\d+(?:\.\d{1,2})?)",
        lower,
    )
    if price:
        found["budget"] = float(price.group(2))
        found["currency"] = currency_of(price.group(1) or lower[price.end() : price.end() + 12])
    minimum = re.search(r"(?:minimum price|over|above|at least)\s*\$?\s*(\d+(?:\.\d{1,2})?)", lower)
    if minimum:
        found["min_price"] = float(minimum.group(1))
    elif re.search(r"\b(?:dollars?|usd|euros?|eur)\b|[$€]", lower):
        found["currency"] = currency_of(lower)
    count = re.search(r"\b(?:top|show)\s*(5|10)\b", lower)
    if count:
        found["limit"] = int(count.group(1))
    size = re.search(r"\bsize\s*(xxl|xl|xs|s|m|l|\d{2})\b", lower)
    if size:
        found["size"] = size.group(1).upper()
    return found


def currency_of(text: str | None) -> str | None:
    if not text:
        return None
    if "$" in text or re.search(r"\b(?:usd|dollars?)\b", text):
        return "USD"
    if "€" in text or re.search(r"\b(?:eur|euros?)\b", text):
        return "EUR"
    return None


def search(state: dict) -> list[dict]:
    """Return exact matches in a stable, useful order."""
    matches = []
    for product in PRODUCTS:
        if state.get("category") and product["category"] != state["category"]:
            continue
        if state.get("color") and product["color"] != state["color"]:
            continue
        if state.get("size") and state["size"] not in [str(s).upper() for s in product["sizes"]]:
            continue
        if state.get("budget") is not None:
            field = "price_usd" if state["currency"] == "USD" else "promotional_price"
            if float(product[field]) >= float(state["budget"]):
                continue
        if state.get("min_price") is not None and float(product["price_usd"]) < float(state["min_price"]):
            continue
        matches.append(product)
    field = "price_usd" if state.get("currency") == "USD" else "promotional_price"
    if state.get("sort") == "cheapest":
        matches.sort(key=lambda item: (item[field], item["sku"]))
    else:
        matches.sort(
            key=lambda item: (
                bool({"floral", "patterned"} & set(item.get("visual_tags", []))),
                item[field],
                item["sku"],
            )
        )
    return matches


def respond(message: str, previous: dict | None = None) -> dict:
    """Resolve a shopper turn and preserve follow-up constraints."""
    text = message.strip()
    if not text:
        return {
            "reply": "Tell me what you would like to find.",
            "products": [],
            "total": 0,
            "state": previous or {},
            "status": "prompt",
        }
    old = dict(previous or {})
    found = extract(text)
    follow_up = bool(re.search(r"\b(cheaper|ones|those|more|instead|only|same)\b", text.lower()))
    if old.get("pending_currency"):
        chosen = found.get("currency")
        if not chosen:
            return {
                "reply": "Do you mean dollars or euros?",
                "products": [],
                "total": 0,
                "state": old,
                "status": "clarify",
            }
        old["currency"] = chosen
        old.pop("pending_currency", None)
        old.update({key: value for key, value in found.items() if key != "currency"})
        state = old
    else:
        state = old if follow_up else {}
        if found.get("category") and old.get("category") != found["category"]:
            state = {}
        state.update(found)
    if "cheaper" in text.lower():
        state["sort"] = "cheapest"
    if state.get("budget") is not None and not state.get("currency"):
        state["pending_currency"] = True
        return {
            "reply": f"Do you mean ${state['budget']:g} or €{state['budget']:g}?",
            "products": [],
            "total": 0,
            "state": state,
            "status": "clarify",
        }
    if not state.get("category") and not state.get("color") and state.get("budget") is None:
        return {
            "reply": "What kind of clothing are you looking for?",
            "products": [],
            "total": 0,
            "state": state,
            "status": "clarify",
        }
    matches = search(state)
    limit = state.get("limit", 10)
    label = " ".join(
        part
        for part in [state.get("color"), CATEGORY_LABELS.get(state.get("category"), "items")]
        if part
    )
    if state.get("budget") is not None:
        symbol = "$" if state["currency"] == "USD" else "€"
        label += f" under {symbol}{state['budget']:g}"
    if not matches:
        reply = f"I found no {label} matching every filter. Try another color or a higher budget."
    elif len(matches) < 5:
        reply = f"I found {len(matches)} matching {label}. Here they are."
    else:
        shown = min(limit, len(matches))
        reply = (
            f"I found {len(matches)} matching {label}. Here are the top {shown}. "
            "Ask for cheaper options or a size to refine them."
        )
    return {
        "reply": reply,
        "products": matches[:limit],
        "total": len(matches),
        "state": state,
        "status": "results",
    }


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(STATIC), **kwargs)

    def do_GET(self):
        path = unquote(urlparse(self.path).path)
        if path == "/api/featured":
            return self.send_json(
                {
                    "products": PRODUCTS[:10],
                    "total": len(PRODUCTS),
                    "categories": dict(Counter(p["category"] for p in PRODUCTS)),
                    "colors": dict(
                        Counter(p["color"] for p in PRODUCTS if p["color"] != "unknown")
                    ),
                }
            )
        if path.startswith("/images/"):
            name = path.removeprefix("/images/")
            if name != Path(name).name or not name.endswith(".jpg"):
                return self.send_error(404)
            image = DATA / "images" / name
            if not image.is_file():
                return self.send_error(404)
            self.send_response(200)
            self.send_header("Content-Type", "image/jpeg")
            self.send_header("Content-Length", str(image.stat().st_size))
            self.end_headers()
            with image.open("rb") as source:
                self.wfile.write(source.read())
            return
        if path == "/":
            self.path = "/index.html"
        return super().do_GET()

    def do_POST(self):
        if urlparse(self.path).path != "/api/search":
            return self.send_error(404)
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length > 16384:
                return self.send_error(413)
            payload = json.loads(self.rfile.read(length))
            message = payload["message"]
            state = payload.get("state")
            if not isinstance(message, str) or not isinstance(state, (dict, type(None))):
                raise ValueError("Invalid request")
            self.send_json(respond(message, state))
        except (ValueError, KeyError, json.JSONDecodeError):
            self.send_error(400, "Invalid search request")

    def send_json(self, value: dict):
        body = json.dumps(value, ensure_ascii=False).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run the local StyleSpeak shopping demo")
    parser.add_argument("--port", type=int, default=8502)
    args = parser.parse_args()
    if not PRODUCTS:
        raise SystemExit(f"Missing demo catalog: {CATALOG}")
    print(f"StyleSpeak demo: http://localhost:{args.port}")
    ThreadingHTTPServer(("127.0.0.1", args.port), Handler).serve_forever()
