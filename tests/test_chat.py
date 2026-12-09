"""Grounding and routing checks for the local chatbot."""

import asyncio
import json
import os
import unittest
from unittest.mock import patch

import httpx

from ai_service.chat import grounded_answer
from ai_service.rag import corpus, retrieve


class ChatGroundingTests(unittest.TestCase):
    def test_chroma_retrieves_recipe_with_source_id(self):
        hits = retrieve("komposisi nasi mandhi ayam", limit=5)
        self.assertIn("resep:R002", [hit["source_id"] for hit in hits])
        recipe = next(doc for doc in corpus() if doc["source_id"] == "resep:R002")
        self.assertEqual(next(hit for hit in hits if hit["source_id"] == "resep:R002")["content"], recipe["content"])

    def test_gemini_answer_requires_known_citation(self):
        hits = [{"source_id": "resep:R002", "source_type": "recipe",
                 "content": "Resep Nasi Mandhi Ayam untuk 10 porsi.", "score": 0.8}]

        def response(_request):
            return httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": "Resep untuk 10 porsi [resep:R002]."}]}, "finishReason": "STOP"}]})

        with patch.dict(os.environ, {"GEMINI_API_KEY": "test-key"}):
            answer, mode = asyncio.run(grounded_answer("Berapa porsi?", hits, transport=httpx.MockTransport(response)))
        self.assertEqual(mode, "gemini_rag")
        self.assertIn("[resep:R002]", answer)

    def test_invalid_citation_uses_source_fallback(self):
        hits = [{"source_id": "resep:R002", "source_type": "recipe",
                 "content": "Resep Nasi Mandhi Ayam untuk 10 porsi.", "score": 0.8}]

        def response(_request):
            return httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": "Resep untuk 10 porsi [resep:PALSU]."}]}, "finishReason": "STOP"}]})

        with patch.dict(os.environ, {"GEMINI_API_KEY": "test-key"}):
            answer, mode = asyncio.run(grounded_answer("Berapa porsi?", hits, transport=httpx.MockTransport(response)))
        self.assertEqual(mode, "extractive_fallback")
        self.assertIn("[resep:R002]", answer)
