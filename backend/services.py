"""
Business logic services
"""
import json
import logging
from typing import Dict, Any, List
import google.generativeai as genai
from backend.prompts import NewsPromptTemplates
from datetime import datetime


logger = logging.getLogger(__name__)


class NewsService:
    """Service for news generation using Gemini"""

    @staticmethod
    def generate_news(
            api_key: str,
            topics: List[str],
            limit: int,
            sort_by: str,
            date_range: Dict[str, str],
            time_range: str,
            language: str,
            output_format: str,
            custom_format: str = "",
            timeout: int = 360
    ) -> Dict[str, Any]:
        """
        Generate news using Gemini API

        Args:
            api_key: Valid Gemini API key
            topics: List of news topics
            limit: Number of articles
            sort_by: Sorting preference
            date_range: Date range dict with 'start' and 'end'
            time_range: Time filter
            language: Language code
            output_format: Output format type
            custom_format: Custom template if applicable
            timeout: Request timeout in seconds

        Returns:
            Dictionary with articles, metadata, and raw response
        """
        try:
            # Configure Gemini
            genai.configure(api_key=api_key)

            # Build prompt
            prompt = NewsPromptTemplates.build_prompt(
                topics=topics,
                limit=limit,
                sort_by=sort_by,
                date_range=date_range,
                time_range=time_range,
                language=language,
                output_format=output_format,
                custom_format=custom_format
            )

            logger.info(f"Generating news for topics: {topics}, limit: {limit}")

            # Initialize model
            model = genai.GenerativeModel('gemini-2.5-flash')

            # Generate content
            response = model.generate_content(
                prompt,
                generation_config=genai.types.GenerationConfig(
                    temperature=0.7,
                    max_output_tokens=8192,
                    top_p=0.95,
                ),
                request_options={'timeout': timeout}
            )

            # logger.debug(f"Received response:{response}")
            raw_text = response.text.strip()
            logger.info(f"Received response of length: {len(raw_text)}")

            articles, metadata, raw_for_frontend = NewsService._parse_response(
                raw_text, output_format, topics, limit, sort_by
            )
            return {
                "articles": [],  # Empty, frontend will parse
                "metadata": metadata,
                "raw_response": raw_for_frontend  # Always send
            }

            '''Frontend will parse the response'''
            # # Parse response
            # articles, metadata = NewsService._parse_response(
            #     raw_text, output_format, topics, limit, sort_by
            # )
            #
            # return {
            #     "articles": articles,
            #     "metadata": metadata,
            #     "raw_response": raw_text #if output_format == "developer_json" else None
            # }


        except Exception as e:
            logger.error(f"Error generating news: {e}")
            raise

    @staticmethod
    def _parse_response(raw_text: str, output_format: str, topics: List[str], limit: int, sort_by: str) -> tuple:
        """
        Simplified - just return raw text for frontend parsing
        """
        metadata = {
            "query_timestamp": datetime.utcnow().isoformat(),
            "topics": topics,
            "total_requested": limit,
            "sort_by": sort_by,
            "total_returned": 0  # Frontend will count
        }

        # Return empty articles, send raw_text to frontend
        return [], metadata, raw_text

    '''Frontend will parse the response'''
    # @staticmethod
    # def _parse_response(
    #         raw_text: str,
    #         output_format: str,
    #         topics: List[str],
    #         limit: int,
    #         sort_by: str
    # ) -> tuple:
    #     """
    #     Parse Gemini response into structured format
    #
    #     Args:
    #         raw_text: Raw response text
    #         output_format: Format type
    #         topics: Original topics
    #         limit: Expected article count
    #         sort_by: Sort preference
    #
    #     Returns:
    #         Tuple of (articles, metadata)
    #     """
    #     articles = []
    #     metadata = {
    #         "query_timestamp": datetime.utcnow().isoformat(),
    #         "topics": topics,
    #         "total_requested": limit,
    #         "sort_by": sort_by
    #     }
    #
    #     # JSON formats
    #     if output_format in ["default_json", "developer_json"]:
    #         # try:
    #         #     # Clean markdown code blocks if present
    #         #     cleaned = raw_text
    #         #     if "json" in raw_text:
    #         #         cleaned = raw_text.split("``````")[0].strip()
    #         #     elif "```" in raw_text:
    #         #         cleaned = raw_text.split("``````")[0].strip()
    #         #
    #         #         # Parse JSON
    #         #         parsed = json.loads(cleaned)
    #         #
    #         #         # Handle array or object
    #         #         if isinstance(parsed, list):
    #         #             articles = parsed
    #         #         elif isinstance(parsed, dict):
    #         #             articles = parsed.get("articles", [])
    #         #         metadata.update(parsed.get("metadata", {}))
    #         #
    #         #         logger.info(f"Parsed {len(articles)} articles from JSON")
    #         #
    #         # except json.JSONDecodeError as e:
    #         #     logger.error(f"JSON parse error: {e}")
    #         #     # Fallback: return raw text as single article
    #         #     articles = [{
    #         #         "title": "Response from Gemini",
    #         #         "content": raw_text,
    #         #         "datetime": metadata["query_timestamp"],
    #         #         "summary": "JSON parsing failed - raw response provided",
    #         #         "link": "",
    #         #         "hashtags": [],
    #         #         "error": str(e)
    #         #     }]
    #
    #         try:
    #             cleaned = raw_text
    #
    #             if "```json" in raw_text:
    #                 cleaned = raw_text.split("``````")[0].strip()
    #             elif "```" in raw_text:
    #                 cleaned = raw_text.split("``````")[0].strip()
    #
    #                 logger.info(f"Cleaned text (first 500 chars): {cleaned[:500]}")  # DEBUG
    #
    #                 parsed = json.loads(cleaned)
    #
    #                 if isinstance(parsed, list):
    #                     articles = parsed
    #                 elif isinstance(parsed, dict):
    #                     articles = parsed.get("articles", [])
    #                 metadata.update(parsed.get("metadata", {}))
    #
    #                 logger.info(f"Parsed {len(articles)} articles from JSON")
    #
    #         except json.JSONDecodeError as e:
    #             logger.error(f"JSON parse error: {e}")
    #             logger.error(f"Raw text (first 1000 chars): {raw_text[:1000]}")  # DEBUG
    #             # ... fallback code
    #
    #     else:
    #         # Non-JSON formats: return formatted text
    #         articles = [{
    #             "title": f"News Digest - {', '.join(topics)}",
    #             "content": raw_text,
    #             "datetime": metadata["query_timestamp"],
    #             "formatted_output": raw_text,
    #             "link": "",
    #             "hashtags": []
    #         }]
    #
    #     metadata["total_returned"] = len(articles)
    #     return articles, metadata
