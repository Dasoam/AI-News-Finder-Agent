"""
Pydantic models for request/response validation
"""
from pydantic import BaseModel, Field, validator
from typing import List, Optional, Dict, Any
from datetime import datetime


class DateRange(BaseModel):
    """Date range for news filtering"""
    start: str = Field(..., description="Start date in YYYY-MM-DD format")
    end: str = Field(..., description="End date in YYYY-MM-DD format")

    @validator('start', 'end')
    def validate_date_format(cls, v):
        """Validate date format"""
        try:
            datetime.strptime(v, '%Y-%m-%d')
            return v
        except ValueError:
            raise ValueError('Date must be in YYYY-MM-DD format')


class ValidateKeyRequest(BaseModel):
    """Request model for API key validation"""
    api_key: str = Field(..., min_length=20, description="Gemini API key or admin hash")


class ValidateKeyResponse(BaseModel):
    """Response model for API key validation"""
    valid: bool
    message: Optional[str] = None
    is_admin: bool = False


class GenerateNewsRequest(BaseModel):
    """Request model for news generation"""
    api_key: str = Field(..., min_length=20, description="Gemini API key or admin hash")
    topics: List[str] = Field(..., min_items=1, max_items=6, description="News topics")
    limit: int = Field(default=6, ge=1, le=50, description="Number of articles")
    sort_by: str = Field(default="Freshness", description="Sort criteria")
    date_range: DateRange
    time_range: str = Field(default="Anytime", description="Time filter")
    output_format: str = Field(default="default_json", description="Output format")
    custom_format: Optional[str] = Field(default="", description="Custom template")
    language: str = Field(default="en", description="Language code")

    @validator('topics')
    def validate_topics(cls, v):
        """Validate topics list"""
        if not v:
            raise ValueError('At least one topic is required')
        if len(v) > 6:
            raise ValueError('Maximum 6 topics allowed')
        # Remove empty strings and strip whitespace
        return [topic.strip() for topic in v if topic.strip()]

    @validator('language')
    def validate_language(cls, v):
        """Validate language code"""
        allowed = ['en', 'hi']
        if v not in allowed:
            raise ValueError(f'Language must be one of: {allowed}')
        return v

    @validator('output_format')
    def validate_format(cls, v):
        """Validate output format"""
        allowed = ['default_json', 'twitter_thread', 'minimal_headlines',
                   'tech_journalist', 'bullet_digest', 'custom']
        if v not in allowed:
            raise ValueError(f'Format must be one of: {allowed}')
        return v


class GenerateNewsResponse(BaseModel):
    """Response model for news generation"""
    articles: List[Dict[str, Any]]
    metadata: Dict[str, Any]
    raw_response: Optional[str] = None


class HealthResponse(BaseModel):
    """Health check response"""
    status: str
    timestamp: str
    version: str = "1.0.0"


class ErrorResponse(BaseModel):
    """Standard error response"""
    error: str
    detail: Optional[str] = None
    timestamp: str
