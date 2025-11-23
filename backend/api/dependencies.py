"""
API Dependencies - Exception handlers and dependency injection
"""
import logging
from datetime import datetime
from fastapi import HTTPException, Request, status
from fastapi.responses import JSONResponse
from backend.models import ErrorResponse

logger = logging.getLogger(__name__)


def setup_exception_handlers(app):
    """Setup all exception handlers for the app"""

    @app.exception_handler(HTTPException)
    async def http_exception_handler(request: Request, exc: HTTPException):
        """Handle HTTP exceptions"""
        return JSONResponse(
            status_code=exc.status_code,
            content=ErrorResponse(
                error=exc.detail,
                detail=str(exc),
                timestamp=datetime.utcnow().isoformat()
            ).dict()
        )

    @app.exception_handler(Exception)
    async def general_exception_handler(request: Request, exc: Exception):
        """Handle unexpected exceptions"""
        from backend.config import get_settings
        settings = get_settings()

        logger.error(f"Unexpected error: {exc}", exc_info=True)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content=ErrorResponse(
                error="Internal server error",
                detail="An unexpected error occurred" if settings.environment == "production" else str(exc),
                timestamp=datetime.utcnow().isoformat()
            ).dict()
        )
