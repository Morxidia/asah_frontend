"""Behavior checks for the data-free API prototype."""

import json
import os
import asyncio
import unittest
from pathlib import Path
from unittest.mock import AsyncMock, patch

import httpx
from fastapi.testclient import TestClient

from ai_service.gemini import GeminiError, Interpretation, interpret_with_gemini, request_payload
from ai_service.logic import build_draft_from_interpretation
from ai_service.main import app
from ai_service.models import GenerateRequest


FIXTURE = Path(__file__).parent / "fixtures" / "synthetic_request.json"
TOKEN = {"X-Service-Token": "test-only-token"}


def sample_request() -> dict:
    return json.loads(FIXTURE.read_text(encoding="utf-8"))


class ServiceTests(unittest.TestCase):
    def setUp(self):
        self.environment = patch.dict(os.environ, {"GENAI_SERVICE_TOKEN": TOKEN["X-Service-Token"], "GEMINI_API_KEY": ""})
        self.environment.start()
        self.addCleanup(self.environment.stop)
        self.client = TestClient(app)

    def test_recipe_portions_and_price_are_calculated_from_supplied_data(self):
        response = self.client.post("/api/v1/procurement/generate", json=sample_request(), headers=TOKEN)
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["outcome"], "draft_ready")
        self.assertEqual(body["draft_items"][0]["quantity"], 50)
        self.assertEqual(body["draft_items"][0]["estimated_cost_idr"], 15000)
        self.assertEqual(body["total_estimated_cost_idr"], 15000)
        self.assertEqual(body["generation_mode"], "deterministic_fallback")

    def test_direct_request_converts_kg_and_missing_price_stays_null(self):
        payload = sample_request()
        payload["message"] = "Beli 2 kg kayu manis"
        response = self.client.post("/api/v1/procurement/generate", json=payload, headers=TOKEN)
        self.assertEqual(response.status_code, 200)
        item = response.json()["draft_items"][0]
        self.assertEqual(item["quantity"], 2000)
        self.assertIsNone(item["id_toko"])
        self.assertIsNone(item["estimated_cost_idr"])

    def test_multiple_direct_items_follow_message_order(self):
        payload = sample_request()
        payload["message"] = "Beli 2 kg kapulaga dan 1 kg kayu manis"
        body = self.client.post("/api/v1/procurement/generate", json=payload, headers=TOKEN).json()
        self.assertEqual(body["outcome"], "draft_ready")
        self.assertEqual([item["quantity"] for item in body["draft_items"]], [2000, 1000])
        self.assertEqual(body["draft_items"][0]["id_bahan"], payload["catalog"][0]["id_bahan"])
        self.assertEqual(body["unmatched_mentions"], [])

    def test_missing_portions_requires_review(self):
        payload = sample_request()
        payload["message"] = "Siapkan Nasi Mandhi besok"
        body = self.client.post("/api/v1/procurement/generate", json=payload, headers=TOKEN).json()
        self.assertEqual(body["outcome"], "needs_clarification")
        self.assertEqual(body["draft_items"], [])

    def test_unknown_material_does_not_invent_catalog_id(self):
        payload = sample_request()
        payload["message"] = "Beli 2 kg saffron"
        body = self.client.post("/api/v1/procurement/generate", json=payload, headers=TOKEN).json()
        self.assertEqual(body["outcome"], "needs_clarification")
        self.assertEqual(body["source_catalog_ids"], [])
        self.assertEqual(body["unmatched_mentions"], ["saffron"])

    def test_zero_quantity_requires_clarification(self):
        payload = sample_request()
        payload["message"] = "Beli 0 g kapulaga"
        body = self.client.post("/api/v1/procurement/generate", json=payload, headers=TOKEN).json()
        self.assertEqual(body["outcome"], "needs_clarification")
        self.assertIsNone(body["draft_items"][0]["quantity"])

    def test_invalid_input_and_bad_token_have_contract_errors(self):
        payload = sample_request()
        payload["message"] = "   "
        invalid = self.client.post("/api/v1/procurement/generate", json=payload, headers=TOKEN)
        self.assertEqual(invalid.status_code, 422)
        self.assertEqual(invalid.json()["error"]["code"], "VALIDATION_ERROR")
        unauthorized = self.client.post("/api/v1/procurement/generate", json=sample_request())
        self.assertEqual(unauthorized.status_code, 401)
        self.assertEqual(unauthorized.json()["error"]["code"], "UNAUTHORIZED")

    def test_optional_models_return_unavailable_without_fake_results(self):
        for path in ("/api/v1/intent/route", "/api/v1/sentiment/analyze"):
            with self.subTest(path=path):
                response = self.client.post(path, json={"message": "Kapulaga habis"}, headers=TOKEN)
                self.assertEqual(response.status_code, 503)
                self.assertEqual(response.json()["error"]["code"], "SERVICE_UNAVAILABLE")

    def test_openapi_contains_contract_paths(self):
        paths = self.client.get("/openapi.json").json()["paths"]
        self.assertIn("/api/v1/procurement/generate", paths)
        self.assertIn("/api/v1/intent/route", paths)
        self.assertIn("/api/v1/sentiment/analyze", paths)

    def test_gemini_payload_sends_no_prices_or_supplier_contacts(self):
        payload = request_payload(GenerateRequest.model_validate(sample_request()))
        encoded = json.dumps(payload)
        self.assertNotIn("price_per_unit_idr", encoded)
        self.assertNotIn("nama_toko", encoded)
        self.assertNotIn("Toko Fiktif A", encoded)
        self.assertNotIn("quantity\": 25", encoded)

    def test_gemini_response_is_reconciled_with_local_recipe_and_price(self):
        captured = {}

        def fake_provider(request: httpx.Request) -> httpx.Response:
            captured["path"] = request.url.path
            captured["key"] = request.headers.get("x-goog-api-key")
            captured["body"] = json.loads(request.content)
            interpretation = {"out_of_scope": False, "recipe_id": "nasi-mandhi-sintetis", "portions": 20, "items": [], "unmatched_mentions": []}
            return httpx.Response(200, json={"candidates": [{"finishReason": "STOP", "content": {"parts": [{"text": json.dumps(interpretation)}]}}]})

        request = GenerateRequest.model_validate(sample_request())
        parsed = asyncio.run(interpret_with_gemini(request, api_key="fake-key", transport=httpx.MockTransport(fake_provider)))
        result = build_draft_from_interpretation(request, parsed)
        self.assertTrue(captured["path"].endswith(":generateContent"))
        self.assertEqual(captured["key"], "fake-key")
        self.assertEqual(captured["body"]["generationConfig"]["responseMimeType"], "application/json")
        self.assertEqual(result.generation_mode, "gemini")
        self.assertEqual(result.draft_items[0].quantity, 50)
        self.assertEqual(result.total_estimated_cost_idr, 15000)

    def test_invalid_gemini_item_falls_back_without_invented_id(self):
        parsed = Interpretation.model_validate({"out_of_scope": False, "recipe_id": "", "portions": 0, "items": [{"id_bahan": "a15dce65-0286-4622-aa8c-5665d993bd58", "quantity": 2, "unit": "g"}], "unmatched_mentions": []})
        with patch.dict(os.environ, {"GEMINI_API_KEY": "fake-key"}), patch("ai_service.main.interpret_with_gemini", new=AsyncMock(return_value=parsed)):
            response = self.client.post("/api/v1/procurement/generate", json=sample_request(), headers=TOKEN)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["generation_mode"], "deterministic_fallback")
        self.assertEqual(response.json()["draft_items"][0]["id_bahan"], sample_request()["catalog"][0]["id_bahan"])

    def test_gemini_direct_item_uses_local_unit_conversion(self):
        request = GenerateRequest.model_validate(sample_request())
        parsed = Interpretation.model_validate({"out_of_scope": False, "recipe_id": "", "portions": 0, "items": [{"id_bahan": str(request.catalog[1].id_bahan), "quantity": 2, "unit": "kg"}], "unmatched_mentions": []})
        result = build_draft_from_interpretation(request, parsed)
        self.assertEqual(result.generation_mode, "gemini")
        self.assertEqual(result.draft_items[0].quantity, 2000)
        self.assertIsNone(result.draft_items[0].estimated_cost_idr)

    def test_gemini_failure_uses_deterministic_fallback(self):
        with patch.dict(os.environ, {"GEMINI_API_KEY": "fake-key"}), patch("ai_service.main.interpret_with_gemini", new=AsyncMock(side_effect=GeminiError("timeout"))):
            response = self.client.post("/api/v1/procurement/generate", json=sample_request(), headers=TOKEN)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["generation_mode"], "deterministic_fallback")


if __name__ == "__main__":
    unittest.main()
