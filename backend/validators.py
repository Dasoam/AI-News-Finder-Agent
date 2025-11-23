"""
Additional validation utilities
"""
import re
from typing import List, Tuple
from datetime import datetime


class InputValidator:
    """Additional input validation beyond Pydantic"""

    @staticmethod
    def validate_date_range(start: str, end: str) -> Tuple[bool, str]:
        """
        Validate date range logic

        Args:
            start: Start date string
            end: End date string

        Returns:
            Tuple of (is_valid, error_message)
        """
        try:
            start_date = datetime.strptime(start, '%Y-%m-%d')
            end_date = datetime.strptime(end, '%Y-%m-%d')

            if start_date > end_date:
                return False, "Start date must be before or equal to end date"

            # Check if date range is too old (optional)
            days_diff = (end_date - start_date).days
            if days_diff > 365:
                return False, "Date range cannot exceed 1 year"

            return True, ""

        except ValueError:
            return False, "Invalid date format"

    @staticmethod
    def sanitize_topics(topics: List[str]) -> List[str]:
        """
        Sanitize topic strings

        Args:
            topics: List of topic strings

        Returns:
            Sanitized topic list
        """
        sanitized = []
        for topic in topics:
            # Remove special characters, keep alphanumeric and spaces
            clean = re.sub(r'[^a-zA-Z0-9\s&-]', '', topic.strip())
            if clean:
                sanitized.append(clean[:100])  # Max 100 chars per topic
        return sanitized

    @staticmethod
    def validate_custom_format(custom_format: str) -> Tuple[bool, str]:
        """
        Validate custom format template

        Args:
            custom_format: Custom template string

        Returns:
            Tuple of (is_valid, error_message)
        """
        if not custom_format:
            return True, ""

        # Check length
        if len(custom_format) > 5000:
            return False, "Custom format too long (max 5000 characters)"

        # Check for required variables
        required_vars = ['{{title}}', '{{link}}']
        missing = [var for var in required_vars if var not in custom_format]

        if missing:
            return False, f"Custom format must include: {', '.join(missing)}"

        return True, ""
