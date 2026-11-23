"""Deterministic draft builder. No Sultaf data, LLM, or trained model is used."""

import re
import unicodedata
from decimal import Decimal

from ai_service.gemini import Interpretation
from ai_service.models import CatalogItem, DraftItem, GenerateRequest, GenerateResponse


UNIT_FACTORS = {
    "g": ("mass", Decimal("1")),
    "gram": ("mass", Decimal("1")),
    "kg": ("mass", Decimal("1000")),
    "ons": ("mass", Decimal("100")),
    "ml": ("volume", Decimal("1")),
    "l": ("volume", Decimal("1000")),
    "liter": ("volume", Decimal("1000")),
    "pcs": ("pcs", Decimal("1")),
    "butir": ("butir", Decimal("1")),
    "ikat": ("ikat", Decimal("1")),
}
QUANTITY = r"(?<![-\d])(?P<quantity>\d+(?:[.,]\d+)?)\s*(?P<unit>kg|gram|ons|g|ml|liter|l|pcs|butir|ikat)"
PORTIONS = re.compile(r"\b(\d+)\s+porsi\b", re.IGNORECASE)


def normalize(value: str) -> str:
    return unicodedata.normalize("NFKC", value).casefold().strip()


def convert(value: float | Decimal, from_unit: str, to_unit: str) -> Decimal | None:
    source = UNIT_FACTORS.get(normalize(from_unit))
    target = UNIT_FACTORS.get(normalize(to_unit))
    if not source or not target or source[0] != target[0]:
        return None
    return Decimal(str(value)) * source[1] / target[1]


def quantity_near_name(message: str, name_start: int, name_end: int) -> tuple[float, str] | None:
    before = message[max(0, name_start - 35):name_start]
    after = message[name_end:name_end + 35]
    match = re.search(rf"{QUANTITY}\s*$", before, re.IGNORECASE)
    if not match:
        match = re.match(rf"^\s*{QUANTITY}\b", after, re.IGNORECASE)
    if not match:
        return None
    return float(match.group("quantity").replace(",", ".")), match.group("unit")


def unmatched_quantity_mentions(message: str, catalog: list[CatalogItem]) -> list[str]:
    """Extract explicit quantity + name fragments without inventing an item ID."""
    unmatched = []
    for match in re.finditer(rf"{QUANTITY}\s+(?P<name>[^\d,.;]+)", message, re.IGNORECASE):
        name = re.split(r"\b(?:dan|untuk|besok|hari ini)\b", match.group("name"), maxsplit=1)[0].strip()
        if name and not any(normalize(item.nama_bahan) == normalize(name) for item in catalog):
            unmatched.append(name)
    return list(dict.fromkeys(unmatched))


def best_offer(request: GenerateRequest, item: CatalogItem):
    choices = []
    for offer in request.supplier_offers:
        if offer.id_bahan != item.id_bahan or not offer.available:
            continue
        one_catalog_unit_in_offer_units = convert(1, item.satuan, offer.unit)
        if one_catalog_unit_in_offer_units is not None:
            price = one_catalog_unit_in_offer_units * Decimal(str(offer.price_per_unit_idr))
            choices.append((price, str(offer.id_toko), offer))
    return min(choices, default=None, key=lambda choice: (choice[0], choice[1]))


def make_item(request: GenerateRequest, catalog_item: CatalogItem, quantity: Decimal | None,
              source_recipe_id: str | None = None) -> DraftItem:
    offer = best_offer(request, catalog_item)
    cost = quantity * offer[0] if quantity is not None and offer else None
    return DraftItem(
        id_bahan=catalog_item.id_bahan,
        quantity=float(quantity) if quantity is not None else None,
        unit=catalog_item.satuan,
        id_toko=offer[2].id_toko if offer else None,
        estimated_cost_idr=float(cost) if cost is not None else None,
        source_recipe_id=source_recipe_id,
        note="",
    )


def build_draft(request: GenerateRequest) -> GenerateResponse:
    message = normalize(request.message)
    catalog = {item.id_bahan: item for item in request.catalog}
    draft = []
    issues = []
    unmatched = []

    matching_recipes = [
        recipe for recipe in request.recipes
        if re.search(rf"(?<!\w){re.escape(normalize(recipe.menu_name))}(?!\w)", message)
    ]
    if matching_recipes:
        portions_match = PORTIONS.search(message)
        if len(matching_recipes) != 1 or not portions_match or int(portions_match.group(1)) == 0:
            issues.append("Menu atau jumlah porsi belum jelas.")
        else:
            recipe = matching_recipes[0]
            factor = Decimal(portions_match.group(1)) / Decimal(recipe.base_portions)
            for ingredient in recipe.ingredients:
                material = catalog[ingredient.id_bahan]
                quantity = convert(ingredient.quantity, ingredient.unit, material.satuan)
                if quantity is None:
                    issues.append(f"Satuan resep {material.nama_bahan} tidak dapat dikonversi.")
                draft.append(make_item(request, material, quantity * factor if quantity is not None else None, recipe.recipe_id))
    else:
        occupied = []
        positioned = []
        for material in sorted(request.catalog, key=lambda item: len(item.nama_bahan), reverse=True):
            pattern = rf"(?<!\w){re.escape(normalize(material.nama_bahan))}(?!\w)"
            for match in re.finditer(pattern, message):
                if any(match.start() < end and match.end() > start for start, end in occupied):
                    continue
                occupied.append((match.start(), match.end()))
                found = quantity_near_name(message, match.start(), match.end())
                quantity = convert(found[0], found[1], material.satuan) if found and found[0] > 0 else None
                if quantity is None:
                    issues.append(f"Jumlah atau satuan {material.nama_bahan} belum jelas.")
                positioned.append((match.start(), make_item(request, material, quantity)))
        draft = [item for _, item in sorted(positioned, key=lambda result: result[0])]
        unmatched = unmatched_quantity_mentions(message, request.catalog)
        if unmatched:
            issues.append("Ada bahan yang tidak ditemukan dalam katalog: " + ", ".join(unmatched) + ".")
        if not draft and not unmatched:
            issues.append("Bahan atau menu belum ditemukan dalam data yang diberikan.")

    # A draft with duplicate catalog IDs would be ambiguous for the buyer.
    if len({item.id_bahan for item in draft}) != len(draft):
        issues.append("Bahan yang sama disebut lebih dari sekali; periksa jumlahnya.")
    complete_cost = bool(draft) and all(item.estimated_cost_idr is not None for item in draft)
    total = sum((Decimal(str(item.estimated_cost_idr)) for item in draft), Decimal(0)) if complete_cost else None
    outcome = "needs_clarification" if issues else "draft_ready"
    assistant_message = (" ".join(dict.fromkeys(issues)) if issues else "Periksa bahan, jumlah, toko, dan biaya sebelum mengirim.")[:1000]
    source_ids = list(dict.fromkeys(item.id_bahan for item in draft))
    return GenerateResponse(
        outcome=outcome,
        generation_mode="deterministic_fallback",
        intent="procurement_request",
        assistant_message=assistant_message,
        draft_items=draft,
        unmatched_mentions=unmatched,
        source_catalog_ids=source_ids,
        total_estimated_cost_idr=float(total) if total is not None else None,
    )


def build_draft_from_interpretation(request: GenerateRequest, interpretation: Interpretation) -> GenerateResponse:
    """Use Gemini only for extraction; validate IDs and calculate amounts locally."""
    if interpretation.out_of_scope:
        return GenerateResponse(
            outcome="out_of_scope",
            generation_mode="gemini",
            intent=None,
            assistant_message="Saya hanya membantu kebutuhan pengadaan bahan restoran.",
            draft_items=[],
            unmatched_mentions=[],
            source_catalog_ids=[],
            total_estimated_cost_idr=None,
        )

    catalog = {item.id_bahan: item for item in request.catalog}
    draft: list[DraftItem] = []
    issues: list[str] = []
    unmatched = [name.strip()[:100] for name in interpretation.unmatched_mentions[:20] if name.strip()]

    if interpretation.recipe_id:
        if interpretation.items:
            raise ValueError("Gemini mencampur resep dan item langsung")
        recipe = next((item for item in request.recipes if item.recipe_id == interpretation.recipe_id), None)
        if recipe is None:
            raise ValueError("Gemini memilih resep yang tidak diberikan")
        if interpretation.portions == 0:
            issues.append("Jumlah porsi belum jelas.")
        else:
            factor = Decimal(interpretation.portions) / Decimal(recipe.base_portions)
            for ingredient in recipe.ingredients:
                material = catalog[ingredient.id_bahan]
                quantity = convert(ingredient.quantity, ingredient.unit, material.satuan)
                if quantity is None:
                    issues.append(f"Satuan resep {material.nama_bahan} tidak dapat dikonversi.")
                draft.append(make_item(request, material, quantity * factor if quantity is not None else None, recipe.recipe_id))
    else:
        for interpreted in interpretation.items:
            material = catalog.get(interpreted.id_bahan)
            if material is None:
                raise ValueError("Gemini memilih ID bahan yang tidak diberikan")
            quantity = convert(interpreted.quantity, interpreted.unit, material.satuan) if interpreted.quantity > 0 else None
            if quantity is None:
                issues.append(f"Jumlah atau satuan {material.nama_bahan} belum jelas.")
            draft.append(make_item(request, material, quantity))

    if len({item.id_bahan for item in draft}) != len(draft):
        issues.append("Bahan yang sama disebut lebih dari sekali; periksa jumlahnya.")
    if unmatched:
        issues.append("Ada bahan yang tidak ditemukan dalam katalog: " + ", ".join(unmatched) + ".")
    if not draft and not issues:
        issues.append("Bahan atau menu belum ditemukan dalam data yang diberikan.")

    complete_cost = bool(draft) and all(item.estimated_cost_idr is not None for item in draft)
    total = sum((Decimal(str(item.estimated_cost_idr)) for item in draft), Decimal(0)) if complete_cost else None
    return GenerateResponse(
        outcome="needs_clarification" if issues else "draft_ready",
        generation_mode="gemini",
        intent="procurement_request",
        assistant_message=(" ".join(dict.fromkeys(issues)) if issues else "Periksa bahan, jumlah, toko, dan biaya sebelum mengirim.")[:1000],
        draft_items=draft,
        unmatched_mentions=unmatched,
        source_catalog_ids=list(dict.fromkeys(item.id_bahan for item in draft)),
        total_estimated_cost_idr=float(total) if total is not None else None,
    )
