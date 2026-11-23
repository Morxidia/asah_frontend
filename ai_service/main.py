"""FastAPI entry point for the data-free Gen AI service prototype."""

import os
import secrets
from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.security import APIKeyHeader
from dotenv import load_dotenv

from ai_service.gemini import GeminiError, interpret_with_gemini
from ai_service.logic import build_draft, build_draft_from_interpretation
from ai_service.models import (
    ErrorResponse,
    GenerateRequest,
    GenerateResponse,
    IntentResponse,
    SentimentResponse,
    TextRequest,
)


load_dotenv(Path(__file__).resolve().parents[1] / ".env", override=False)

app = FastAPI(title="Sultaf Gen AI Service", version="0.3.0")
service_token = APIKeyHeader(name="X-Service-Token", auto_error=False)
common_errors = {
    401: {"model": ErrorResponse, "description": "Token layanan tidak valid."},
    422: {"model": ErrorResponse, "description": "Request tidak valid."},
    503: {"model": ErrorResponse, "description": "Model atau layanan belum tersedia."},
    504: {"model": ErrorResponse, "description": "Layanan AI melewati batas waktu."},
}


def require_service_token(value: str | None = Depends(service_token)) -> None:
    configured = os.getenv("GENAI_SERVICE_TOKEN")
    if not configured:
        raise HTTPException(status_code=503, detail={"code": "SERVICE_UNAVAILABLE", "message": "Token layanan belum dikonfigurasi."})
    if not value or not secrets.compare_digest(value, configured):
        raise HTTPException(status_code=401, detail={"code": "UNAUTHORIZED", "message": "Akses layanan ditolak."})


@app.exception_handler(RequestValidationError)
async def validation_error(_request: Request, error: RequestValidationError) -> JSONResponse:
    first = error.errors()[0]
    location = ".".join(str(part) for part in first.get("loc", ()) if part != "body")
    message = f"{location}: {first['msg']}" if location else first["msg"]
    return JSONResponse(status_code=422, content={"error": {"code": "VALIDATION_ERROR", "message": message}})


@app.exception_handler(HTTPException)
async def http_error(_request: Request, error: HTTPException) -> JSONResponse:
    detail = error.detail
    if isinstance(detail, dict) and "code" in detail:
        return JSONResponse(status_code=error.status_code, content={"error": detail})
    return JSONResponse(status_code=error.status_code, content={"error": {"code": "SERVICE_UNAVAILABLE", "message": str(detail)}})


@app.get("/health", include_in_schema=False)
def health() -> dict[str, str]:
    return {"status": "ok", "mode": "prototype"}


@app.post(
    "/api/v1/procurement/generate",
    response_model=GenerateResponse,
    responses={**common_errors, 429: {"model": ErrorResponse, "description": "Kuota AI dibatasi."}},
    dependencies=[Depends(require_service_token)],
)
async def generate(request: GenerateRequest) -> GenerateResponse:
    if not os.getenv("GEMINI_API_KEY"):
        return build_draft(request)
    try:
        interpretation = await interpret_with_gemini(request)
        return build_draft_from_interpretation(request, interpretation)
    except (GeminiError, ValueError):
        # The backup uses only supplied data; no guessed ID, recipe, or price.
        return build_draft(request)


@app.post(
    "/api/v1/intent/route",
    response_model=IntentResponse,
    responses=common_errors,
    dependencies=[Depends(require_service_token)],
)
def route_intent(_request: TextRequest) -> None:
    raise HTTPException(status_code=503, detail={"code": "SERVICE_UNAVAILABLE", "message": "Model intent belum dilatih; endpoint belum tersedia."})


@app.post(
    "/api/v1/sentiment/analyze",
    response_model=SentimentResponse,
    responses=common_errors,
    dependencies=[Depends(require_service_token)],
)
def analyze_sentiment(_request: TextRequest) -> None:
    raise HTTPException(status_code=503, detail={"code": "SERVICE_UNAVAILABLE", "message": "Model sentimen belum dilatih; endpoint belum tersedia."})
