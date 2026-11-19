import re
import json
import asyncio
import random
from typing import Dict, Any, List, Tuple, Optional
import httpx

def to_base_quantity(quantity: float, unit: str) -> Tuple[str, float]:
    """Convert cooking measurements and weights to standard base units (grams, ml, or count)."""
    conversions = {
        # Weight → grams
        "kg": ("weight", 1000),
        "kgs": ("weight", 1000),
        "kilogram": ("weight", 1000),
        "kilograms": ("weight", 1000),
        "g": ("weight", 1),
        "gm": ("weight", 1),
        "gms": ("weight", 1),
        "gram": ("weight", 1),
        "grams": ("weight", 1),
        "mg": ("weight", 0.001),
        "milligram": ("weight", 0.001),
        "milligrams": ("weight", 0.001),
        "oz": ("weight", 28.35),
        "ounce": ("weight", 28.35),
        "ounces": ("weight", 28.35),
        "lb": ("weight", 453.6),
        "lbs": ("weight", 453.6),
        "pound": ("weight", 453.6),
        "pounds": ("weight", 453.6),

        # Volume → millilitres
        "l": ("volume", 1000),
        "liter": ("volume", 1000),
        "liters": ("volume", 1000),
        "litre": ("volume", 1000),
        "litres": ("volume", 1000),
        "ml": ("volume", 1),
        "milliliter": ("volume", 1),
        "milliliters": ("volume", 1),
        "millilitre": ("volume", 1),
        "millilitres": ("volume", 1),

        # Cooking measurements → millilitres
        "tsp": ("volume", 5),
        "teaspoon": ("volume", 5),
        "teaspoons": ("volume", 5),
        "tbsp": ("volume", 15),
        "tablespoon": ("volume", 15),
        "tablespoons": ("volume", 15),
        "cup": ("volume", 240),
        "cups": ("volume", 240),
        "glass": ("volume", 250),
        "glasses": ("volume", 250),
        "drop": ("volume", 0.05),
        "drops": ("volume", 0.05),

        # Count
        "piece": ("count", 1),
        "pieces": ("count", 1),
        "pc": ("count", 1),
        "pcs": ("count", 1),
        "nos": ("count", 1),
        "no": ("count", 1),
        "count": ("count", 1),
        "item": ("count", 1),
        "items": ("count", 1),
        "unit": ("count", 1),
        "units": ("count", 1),
        "pod": ("count", 1),
        "pods": ("count", 1),
        "clove": ("count", 1),
        "cloves": ("count", 1),
        "strand": ("count", 1),
        "strands": ("count", 1),
        "stick": ("count", 1),
        "sticks": ("count", 1),
        "leaf": ("count", 1),
        "leaves": ("count", 1),
        "sprig": ("count", 1),
        "sprigs": ("count", 1),
        "bunch": ("count", 1),
        "bunches": ("count", 1),
        "stalk": ("count", 1),
        "stalks": ("count", 1),
        "pinch": ("count", 1),
        "pinches": ("count", 1),
        "slice": ("count", 1),
        "slices": ("count", 1),
        "packet": ("count", 1),
        "packets": ("count", 1),
        "pack": ("count", 1),
        "packs": ("count", 1),
        "box": ("count", 1),
        "boxes": ("count", 1),
        "bottle": ("count", 1),
        "bottles": ("count", 1),
        "can": ("count", 1),
        "cans": ("count", 1),
    }

    clean_unit = str(unit or "").lower().strip()
    if clean_unit not in conversions:
        # Graceful fallback: treat any unrecognized unit as a count instead of crashing the pipeline
        return "count", float(quantity)

    dimension, factor = conversions[clean_unit]
    return dimension, float(quantity) * factor

def parse_quantity(description: Optional[str]) -> Optional[Tuple[str, float]]:
    """Parse product description to extract dimension and base quantity."""
    if not description:
        return None

    match = re.search(
        r"(\d+(?:\.\d+)?)\s*(kg|kilograms?|kgs?|g|grams?|gms?|gm|mg|milligrams?|liters?|litres?|l|ml|milliliters?|millilitres?|pieces?|pcs?|nos?|no|tsp|teaspoons?|tbsp|tablespoons?|cups?|pods?|cloves?|strands?|sticks?|leaves?|sprigs?|bunches?|pinches?|slices?|packets?|packs?|boxes?|bottles?|cans?)\s*(?:x\s*(\d+))?",
        description.lower()
    )

    if not match:
        return None

    value = float(match.group(1))
    unit = match.group(2)
    count = int(match.group(3) or 1)

    conversions = {
        "kg": ("weight", 1000),
        "kgs": ("weight", 1000),
        "kilogram": ("weight", 1000),
        "kilograms": ("weight", 1000),
        "g": ("weight", 1),
        "gm": ("weight", 1),
        "gms": ("weight", 1),
        "gram": ("weight", 1),
        "grams": ("weight", 1),
        "mg": ("weight", 0.001),
        "milligram": ("weight", 0.001),
        "milligrams": ("weight", 0.001),

        "l": ("volume", 1000),
        "liter": ("volume", 1000),
        "liters": ("volume", 1000),
        "litre": ("volume", 1000),
        "litres": ("volume", 1000),
        "ml": ("volume", 1),
        "milliliter": ("volume", 1),
        "milliliters": ("volume", 1),
        "millilitre": ("volume", 1),
        "millilitres": ("volume", 1),
        "tsp": ("volume", 5),
        "teaspoon": ("volume", 5),
        "teaspoons": ("volume", 5),
        "tbsp": ("volume", 15),
        "tablespoon": ("volume", 15),
        "tablespoons": ("volume", 15),
        "cup": ("volume", 240),
        "cups": ("volume", 240),

        "piece": ("count", 1),
        "pieces": ("count", 1),
        "pc": ("count", 1),
        "pcs": ("count", 1),
        "nos": ("count", 1),
        "no": ("count", 1),
        "pod": ("count", 1),
        "pods": ("count", 1),
        "clove": ("count", 1),
        "cloves": ("count", 1),
        "strand": ("count", 1),
        "strands": ("count", 1),
        "stick": ("count", 1),
        "sticks": ("count", 1),
        "leaf": ("count", 1),
        "leaves": ("count", 1),
        "sprig": ("count", 1),
        "sprigs": ("count", 1),
        "bunch": ("count", 1),
        "bunches": ("count", 1),
        "pinch": ("count", 1),
        "pinches": ("count", 1),
        "slice": ("count", 1),
        "slices": ("count", 1),
        "packet": ("count", 1),
        "packets": ("count", 1),
        "pack": ("count", 1),
        "packs": ("count", 1),
        "box": ("count", 1),
        "boxes": ("count", 1),
        "bottle": ("count", 1),
        "bottles": ("count", 1),
        "can": ("count", 1),
        "cans": ("count", 1),
    }

    if unit not in conversions:
        return "count", value * count

    dimension, factor = conversions[unit]
    return dimension, value * factor * count

def parse_search_result(result: Any) -> Dict[str, Any]:
    """Parse output from Swiggy Instamart search tool."""
    if isinstance(result, dict):
        return result

    if isinstance(result, str):
        return json.loads(result)

    if isinstance(result, list):
        for item in result:
            text = (
                item.get("text")
                if isinstance(item, dict)
                else getattr(item, "text", None)
            )
            if text:
                try:
                    return json.loads(text)
                except json.JSONDecodeError:
                    continue

    raise ValueError("Could not parse Instamart search response")

def update_shopping_list(
    shopping_list: List[Dict[str, Any]],
    updates: List[Dict[str, Any]]
) -> List[Dict[str, Any]]:
    """Apply structured updates (SET_QUANTITY, REMOVE, ADD, REPLACE) to a shopping list with safe fallbacks."""
    updated_list = [item.copy() for item in shopping_list]

    for update in updates:
        if not isinstance(update, dict):
            continue

        ingredient = str(update.get("ingredient") or "").strip().lower()
        action = str(update.get("action") or "").strip().upper()

        if action == "SET_QUANTITY":
            qty = float(update.get("quantity") or 1)
            unit = str(update.get("unit") or "piece")
            for item in updated_list:
                if item.get("name", "").strip().lower() == ingredient:
                    item["quantity"] = qty
                    item["unit"] = unit
                    break

        elif action == "REMOVE":
            updated_list = [
                item for item in updated_list
                if item.get("name", "").strip().lower() != ingredient
            ]

        elif action == "ADD":
            name = str(update.get("ingredient") or "").strip()
            if name:
                updated_list.append({
                    "name": name,
                    "quantity": float(update.get("quantity") or 1),
                    "unit": str(update.get("unit") or "piece")
                })

        elif action == "REPLACE":
            replacement = str(update.get("replacement") or update.get("name") or "").strip()
            if replacement:
                for item in updated_list:
                    if item.get("name", "").strip().lower() == ingredient:
                        item["name"] = replacement
                        break

    return updated_list

async def invoke_with_retry(tool: Any, args: Dict[str, Any], max_retries: int = 5) -> Any:
    """Invoke tool with exponential backoff on HTTP 429 rate limit."""
    for attempt in range(max_retries):
        try:
            return await tool.ainvoke(args)
        except httpx.HTTPStatusError as e:
            if e.response.status_code != 429:
                raise
            if attempt == max_retries - 1:
                raise

            wait_time = min(2 ** attempt, 30) + random.uniform(0, 1)
            await asyncio.sleep(wait_time)


def extract_bridge_url(obj: Any) -> Optional[str]:
    """Recursively search for bridgeUrl, bridge_url, paymentUrl, or upiUrl in a nested structure or string."""
    if not obj:
        return None

    if isinstance(obj, dict):
        for k, v in obj.items():
            if k.lower() in ("bridgeurl", "bridge_url", "paymenturl", "payment_url", "redirecturl", "redirect_url", "intenturl", "intent_url") and isinstance(v, str):
                return v
            res = extract_bridge_url(v)
            if res:
                return res

    elif isinstance(obj, list):
        for item in obj:
            res = extract_bridge_url(item)
            if res:
                return res

    elif isinstance(obj, str):
        if "{" in obj and "}" in obj:
            try:
                parsed = json.loads(obj)
                return extract_bridge_url(parsed)
            except Exception:
                pass
        match = re.search(r'["\']?(?:bridgeUrl|bridge_url|paymentUrl|redirectUrl)["\']?\s*[:=]\s*["\'](https?://[^"\']+)["\']', obj, re.IGNORECASE)
        if match:
            return match.group(1)

    return None
