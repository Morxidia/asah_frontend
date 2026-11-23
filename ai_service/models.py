"""Request and response models matching docs/api-contract.json."""

from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)


class TextRequest(StrictModel):
    message: str = Field(min_length=1, max_length=2000)

    @field_validator("message")
    @classmethod
    def nonblank_message(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("message wajib diisi")
        return value


class CatalogItem(StrictModel):
    id_bahan: UUID
    nama_bahan: str = Field(min_length=1, max_length=100)
    satuan: str = Field(min_length=1, max_length=20)
    spesifikasi: str = Field(default="", max_length=500)


class RecipeIngredient(StrictModel):
    id_bahan: UUID
    quantity: float = Field(gt=0)
    unit: str = Field(min_length=1, max_length=20)


class Recipe(StrictModel):
    recipe_id: str = Field(min_length=1, max_length=100)
    menu_name: str = Field(min_length=1, max_length=150)
    base_portions: int = Field(ge=1)
    ingredients: list[RecipeIngredient] = Field(min_length=1)


class SupplierOffer(StrictModel):
    id_toko: UUID
    id_bahan: UUID
    nama_toko: str = Field(min_length=1, max_length=150)
    unit: str = Field(min_length=1, max_length=20)
    price_per_unit_idr: float = Field(ge=0)
    available: bool


class GenerateRequest(TextRequest):
    catalog: list[CatalogItem] = Field(min_length=1, max_length=500)
    recipes: list[Recipe] = Field(default_factory=list, max_length=100)
    supplier_offers: list[SupplierOffer] = Field(default_factory=list, max_length=1000)

    @model_validator(mode="after")
    def references_exist(self) -> "GenerateRequest":
        ids = [item.id_bahan for item in self.catalog]
        if len(ids) != len(set(ids)):
            raise ValueError("catalog.id_bahan harus unik")
        known = set(ids)
        recipe_ids = [recipe.recipe_id for recipe in self.recipes]
        if len(recipe_ids) != len(set(recipe_ids)):
            raise ValueError("recipe_id harus unik")
        for recipe in self.recipes:
            for ingredient in recipe.ingredients:
                if ingredient.id_bahan not in known:
                    raise ValueError("recipe ingredient tidak ada dalam catalog")
        for offer in self.supplier_offers:
            if offer.id_bahan not in known:
                raise ValueError("supplier offer tidak ada dalam catalog")
        return self


Intent = Literal[
    "procurement_request", "supplier_inquiry", "urgent_stockout", "general_faq"
]
Outcome = Literal["draft_ready", "needs_clarification", "answered", "out_of_scope"]
GenerationMode = Literal["gemini", "deterministic_fallback"]


class DraftItem(StrictModel):
    id_bahan: UUID
    quantity: float | None = Field(gt=0)
    unit: str
    id_toko: UUID | None
    estimated_cost_idr: float | None
    source_recipe_id: str | None
    note: str = Field(max_length=500)


class GenerateResponse(StrictModel):
    outcome: Outcome
    generation_mode: GenerationMode
    intent: Intent | None
    assistant_message: str = Field(min_length=1, max_length=1000)
    draft_items: list[DraftItem]
    unmatched_mentions: list[str]
    source_catalog_ids: list[UUID]
    total_estimated_cost_idr: float | None


class IntentResponse(StrictModel):
    in_scope: bool
    intent: Intent | None
    confidence: float = Field(ge=0, le=1)


class SentimentResponse(StrictModel):
    label: Literal["positive", "negative"]
    confidence: float = Field(ge=0, le=1)


class ErrorDetail(StrictModel):
    code: Literal[
        "UNAUTHORIZED", "VALIDATION_ERROR", "RATE_LIMITED", "SERVICE_UNAVAILABLE", "TIMEOUT"
    ]
    message: str = Field(min_length=1)


class ErrorResponse(StrictModel):
    error: ErrorDetail
