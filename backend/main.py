"""
AI News Finder - Main Application Entry Point
"""
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from slowapi import _rate_limit_exceeded_handler

from backend.config import get_settings
from backend.middleware import add_logging_middleware, add_security_headers
from backend.api.routes import router
from backend.api.dependencies import setup_exception_handlers

# Configure logging
logging.basicConfig(
    level=logging.INFO,  # Change from INFO to DEBUG
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(),  # Console output
        logging.FileHandler('app.log')  # Also save to file
    ]
)
logger = logging.getLogger(__name__)

# Load settings
settings = get_settings()

# Initialize FastAPI app
app = FastAPI(
    title="AI News Finder API",
    description="Secure backend for AI-powered news search using Gemini",
    version="1.0.0",
    docs_url="/docs" if settings.environment == "development" else None,
    redoc_url="/redoc" if settings.environment == "development" else None
)

# Initialize rate limiter
limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.get_allowed_origins(),
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
    max_age=3600
)

# Custom Middleware
app.middleware("http")(add_logging_middleware)
app.middleware("http")(add_security_headers)

# Setup exception handlers
setup_exception_handlers(app)

# Include routers
app.include_router(router)

# Startup/Shutdown events
@app.on_event("startup")
async def startup_event():
    logger.info("Starting AI News Finder API")
    logger.info(f"Environment: {settings.environment}")
    logger.info(f"Rate limits: {settings.rate_limit_per_minute}/min, {settings.rate_limit_per_hour}/hour")

@app.on_event("shutdown")
async def shutdown_event():
    logger.info("Shutting down AI News Finder API")

# Run server
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.environment == "development",
        log_level="info"
    )
