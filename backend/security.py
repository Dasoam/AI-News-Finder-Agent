"""
Security utilities for API key validation and admin access
"""
import hashlib
import secrets
import logging
from typing import Tuple
import google.generativeai as genai

logger = logging.getLogger(__name__)


class SecurityManager:
    """Manages security operations including API key validation and admin access"""

    @staticmethod
    def generate_admin_hash(password: str) -> str:
        """
        Generate SHA-256 hash for admin password

        Args:
            password: Plain text password

        Returns:
            Hexadecimal hash string
        """
        return hashlib.sha256(password.encode('utf-8')).hexdigest()

    @staticmethod
    def verify_admin_hash(input_hash: str, stored_hash: str) -> bool:
        """
        Verify admin access hash using constant-time comparison

        Args:
            input_hash: User-provided hash
            stored_hash: Stored admin hash from environment

        Returns:
            True if hashes match, False otherwise
        """
        try:
            # Use secrets.compare_digest for timing-attack resistance
            return secrets.compare_digest(input_hash.strip(), stored_hash.strip())
        except Exception as e:
            logger.error(f"Hash comparison error: {e}")
            return False

    @staticmethod
    def validate_gemini_api_key(api_key: str, timeout: int = 10) -> Tuple[bool, str]:
        """
        Validate Gemini API key by making a test call

        Args:
            api_key: Gemini API key to validate
            timeout: Timeout in seconds for validation

        Returns:
            Tuple of (is_valid: bool, message: str)
        """
        if not api_key or not isinstance(api_key, str):
            return False, "API key is required and must be a string"

        # Check key format (basic validation)
        if len(api_key) < 20:
            return False, "API key format is invalid"

        try:
            # Configure Gemini with the provided key
            genai.configure(api_key=api_key)

            # Create a minimal model instance
            model = genai.GenerativeModel('gemini-2.5-flash')

            # Make a minimal test call
            response = model.generate_content(
                "Respond with only: OK.",
                generation_config=genai.types.GenerationConfig(
                    temperature=0,
                    max_output_tokens=100,
                ),
                request_options={'timeout': timeout}
            )

            # Verify response
            if response.text or response.text.strip().upper() == "OK":
                return True, "API key is valid and active"
            else:
                return False, "API key validation failed - unexpected response"

        except Exception as e:
            error_msg = str(e).lower()

            # Handle specific error types
            if "api_key" in error_msg or "authentication" in error_msg or "401" in error_msg:
                return False, "Invalid API key - authentication failed"
            elif "quota" in error_msg or "429" in error_msg:
                return False, "API key quota exceeded"
            elif "timeout" in error_msg:
                return False, "Validation timeout - please try again"
            else:
                logger.error(f"API key validation error: {e}")
                return False, f"Validation error: {str(e)[:100]}"

    @staticmethod
    def sanitize_api_key_for_logging(api_key: str) -> str:
        """
        Sanitize API key for safe logging

        Args:
            api_key: Full API key

        Returns:
            Partially masked API key
        """
        if not api_key or len(api_key) < 8:
            return "***"
        return f"{api_key[:4]}...{api_key[-4:]}"
