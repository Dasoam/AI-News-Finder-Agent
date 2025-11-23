"""
API Routes - All endpoint definitions
"""
import logging
from datetime import datetime
from fastapi import APIRouter, HTTPException, Request, status
from slowapi import Limiter
from slowapi.util import get_remote_address

from backend.config import get_settings
from backend.security import SecurityManager
from backend.validators import InputValidator
from backend.services import NewsService
from backend.models import (
    ValidateKeyRequest,
    ValidateKeyResponse,
    GenerateNewsRequest,
    GenerateNewsResponse,
    HealthResponse
)

logger = logging.getLogger(__name__)
settings = get_settings()
security = SecurityManager()
limiter = Limiter(key_func=get_remote_address)

# Create router
router = APIRouter()


# ==================== ROOT ENDPOINT ====================

@router.get("/", tags=["Root"])
async def root():
    """Root endpoint with API information"""
    return {
        "message": "AI News Finder API",
        "version": "1.0.0",
        "status": "operational",
        "endpoints": {
            "health": "/health",
            "validate_key": "/validate-key",
            "generate_news": "/generate-news"
        }
    }


# ==================== HEALTH CHECK ====================

@router.get("/health", response_model=HealthResponse, tags=["Health"])
@limiter.limit("30/minute")
async def health_check(request: Request):
    """Health check endpoint"""
    return HealthResponse(
        status="ok",
        timestamp=datetime.utcnow().isoformat(),
        version="1.0.0"
    )


# ==================== VALIDATE API KEY ====================

@router.post("/validate-key", response_model=ValidateKeyResponse, tags=["Authentication"])
@limiter.limit(f"{settings.rate_limit_per_minute}/minute")
async def validate_key(request: Request, body: ValidateKeyRequest):
    """
    Validate API key or admin hash

    - If admin hash provided: Verify against stored hash
    - If API key provided: Validate with Gemini
    """
    try:
        api_key = body.api_key.strip()

        # Check if it's admin hash
        if security.verify_admin_hash(api_key, settings.admin_access_hash):
            logger.info("Admin access validated")
            return ValidateKeyResponse(
                valid=True,
                message="Admin access granted",
                is_admin=True
            )

        # Validate as regular Gemini API key
        is_valid, message = security.validate_gemini_api_key(
            api_key,
            timeout=settings.default_timeout
        )

        if is_valid:
            logger.info(f"API key validated: {security.sanitize_api_key_for_logging(api_key)}")
        else:
            logger.warning(f"API key validation failed: {message}")

        return ValidateKeyResponse(
            valid=is_valid,
            message=message,
            is_admin=False
        )

    except Exception as e:
        logger.error(f"Validation error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Validation service error"
        )


# ==================== GENERATE NEWS ====================

@router.post("/generate-news", response_model=GenerateNewsResponse, tags=["News"])
@limiter.limit(f"{settings.rate_limit_per_hour}/hour")
async def generate_news(request: Request, body: GenerateNewsRequest):
    """
    Generate news articles using Gemini API

    - Supports admin hash or user API key
    - Validates all inputs
    - Returns structured news data
    """
    try:
        # Sanitize and validate inputs
        topics = InputValidator.sanitize_topics(body.topics)
        if not topics:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No valid topics provided"
            )

        # Validate date range
        is_valid_date, date_error = InputValidator.validate_date_range(
            body.date_range.start,
            body.date_range.end
        )
        if not is_valid_date:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=date_error
            )

        # Validate custom format if provided
        if body.output_format == "custom":
            is_valid_format, format_error = InputValidator.validate_custom_format(body.custom_format)
            if not is_valid_format:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=format_error
                )

        # Determine which API key to use
        user_input = body.api_key.strip()

        # Check if admin hash
        if security.verify_admin_hash(user_input, settings.admin_access_hash):
            api_key_to_use = settings.admin_gemini_api_key
            is_admin = True
            logger.info("Admin access granted - using admin API key")
        else:
            # Validate user's API key
            is_valid, message = security.validate_gemini_api_key(
                user_input,
                timeout=settings.default_timeout
            )
            if not is_valid:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail=f"Invalid API key: {message}"
                )
            api_key_to_use = user_input
            is_admin = False
            logger.info(f"Using user API key: {security.sanitize_api_key_for_logging(user_input)}")

        # Generate news
        result = NewsService.generate_news(
            api_key=api_key_to_use,
            topics=topics,
            limit=body.limit,
            sort_by=body.sort_by,
            date_range={"start": body.date_range.start, "end": body.date_range.end},
            time_range=body.time_range,
            language=body.language,
            output_format=body.output_format,
            custom_format=body.custom_format,
            timeout=settings.default_timeout
        )

        # Add admin flag to metadata
        result["metadata"]["is_admin"] = is_admin

        logger.info(f"Generated {len(result['articles'])} articles")

        return GenerateNewsResponse(**result)

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generating news: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate news"
        )
