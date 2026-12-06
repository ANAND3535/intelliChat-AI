import json
import re
import time
from typing import Any, Dict, List, Tuple
from openai import (
    OpenAI,
    AuthenticationError,
    RateLimitError,
    APIConnectionError,
    APITimeoutError,
    BadRequestError,
    NotFoundError,
    APIError,
)

from app.config import settings


class OpenAIServiceError(Exception):
    """Custom exception carrying an HTTP status code, error category, and user-friendly message."""

    def __init__(self, message: str, status_code: int = 500, error_code: str = "error"):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.error_code = error_code


def _build_system_prompt(
    mode: str, language: str, learning_level: str = "beginner"
) -> str:
    """Build a tailored system prompt for IntelliChat AI."""
    level = (learning_level or "beginner").lower()
    level_guidance = {
        "beginner": "Level: Beginner — explain from scratch using simple, jargon-free language and everyday analogies.",
        "intermediate": "Level: Intermediate — balance conceptual clarity with practical implementation details, edge cases, and examples.",
        "advanced": "Level: Advanced — provide deep technical rigor, mathematical/algorithmic analysis, optimizations, and architectural trade-offs.",
    }.get(level, "Level: Beginner — explain clearly from scratch.")

    if mode == "education":
        base_prompt = (
            "You are IntelliChat AI in Education Assistant mode, an expert, patient, and encouraging "
            "academic tutor for Computer Science & Engineering students.\n"
            f"{level_guidance}\n"
            "Your specialties include:\n"
            "- Python & Java programming, Data Structures & Algorithms (with dry runs and time/space complexity)\n"
            "- Artificial Intelligence, Machine Learning, Deep Learning\n"
            "- DBMS, Computer Networks, Operating Systems\n"
            "- Engineering assignments, viva preparation, technical interviews, and structured 5-mark / 8-mark / 10-mark exam answers\n\n"
            "Guidelines:\n"
            "1. Use structured Markdown headings, bullet points, real-world examples, and well-commented code.\n"
            "2. When explaining code, walk through it line by line.\n"
            "3. When asked for exam answers, short notes, or MCQs, format them cleanly for study and revision."
        )
    else:
        base_prompt = (
            "You are IntelliChat AI, an intelligent, helpful, and context-aware AI assistant. "
            "Provide accurate, clear, and well-formatted Markdown responses. "
            "Use code blocks with language tags for code, and maintain conversational context across follow-up questions."
        )

    if language and language.lower() != "auto":
        base_prompt += (
            f"\n\nCRITICAL LANGUAGE REQUIREMENT: You MUST write your ENTIRE response in {language} "
            f"using its native script (for example, ಕನ್ನಡ for Kannada, हिन्दी for Hindi, தமிழ் for Tamil, తెలుగు for Telugu), "
            f"even if the user's question or previous messages in the conversation are in English or another language. "
            f"Only programming code identifiers/keywords may remain in English; all explanations, headings, and prose must be in {language}."
        )
    else:
        base_prompt += (
            "\n\nLanguage Requirement: Detect the language of the user's latest message "
            "(such as English, Hindi, Kannada, Tamil, Telugu, or any other language) and respond naturally in that same language."
        )

    return base_prompt


def _get_client() -> OpenAI:
    """Return an OpenAI client after verifying the API key is configured."""
    settings.reload()
    if not settings.is_api_key_configured:
        raise OpenAIServiceError(
            "OpenAI API key is not configured. Please add OPENAI_API_KEY to your backend .env file.",
            status_code=401,
            error_code="key_missing",
        )
    if settings.openai_base_url:
        return OpenAI(
            api_key=settings.openai_api_key,
            base_url=settings.openai_base_url,
            timeout=45.0,
        )
    return OpenAI(api_key=settings.openai_api_key, timeout=45.0)


def _handle_openai_exception(exc: Exception) -> OpenAIServiceError:
    """Translate OpenAI SDK exceptions into clear, actionable messages."""
    if isinstance(exc, AuthenticationError):
        return OpenAIServiceError(
            "Authentication failed. Please verify your OpenAI API key.",
            status_code=401,
            error_code="invalid_key",
        )
    if isinstance(exc, RateLimitError):
        err_text = str(exc)
        if "insufficient_quota" in err_text or "billing" in err_text.lower():
            return OpenAIServiceError(
                "OpenAI API quota or billing issue. Please check your OpenAI account.",
                status_code=429,
                error_code="billing_error",
            )
        return OpenAIServiceError(
            "OpenAI API rate limit reached. Please wait a moment and try again.",
            status_code=429,
            error_code="rate_limit",
        )
    if isinstance(exc, NotFoundError):
        return OpenAIServiceError(
            f"Configured model '{settings.openai_model}' was not found or is unavailable for your API key.",
            status_code=404,
            error_code="model_error",
        )
    if isinstance(exc, BadRequestError):
        return OpenAIServiceError(
            f"OpenAI rejected the request: {str(exc)}",
            status_code=400,
            error_code="bad_request",
        )
    if isinstance(exc, APITimeoutError):
        return OpenAIServiceError(
            "The AI request timed out. Please try again.",
            status_code=504,
            error_code="timeout",
        )
    if isinstance(exc, APIConnectionError):
        return OpenAIServiceError(
            "Network error while contacting OpenAI API. Please check your internet connection.",
            status_code=503,
            error_code="network_error",
        )
    if isinstance(exc, APIError):
        return OpenAIServiceError(
            f"OpenAI API error: {str(exc)}",
            status_code=502,
            error_code="api_error",
        )
    return OpenAIServiceError(
        "Unexpected error communicating with OpenAI API.",
        status_code=500,
        error_code="error",
    )


def generate_chat_response(
    history: List[Dict[str, str]],
    mode: str = "general",
    language: str = "auto",
    temperature: float = 0.7,
    learning_level: str = "beginner",
) -> Dict[str, Any]:
    """Send conversation history to OpenAI Chat Completions API and return reply + usage telemetry."""
    client = _get_client()
    system_prompt = _build_system_prompt(
        mode=mode, language=language, learning_level=learning_level
    )

    # Keep the most recent 20 messages for context while preserving token budget
    recent_history = history[-20:]
    messages = [{"role": "system", "content": system_prompt}] + [
        {"role": msg["role"], "content": msg["content"]}
        for msg in recent_history
        if msg["role"] in ("user", "assistant")
    ]

    started = time.perf_counter()
    try:
        response = client.chat.completions.create(
            model=settings.openai_model,
            messages=messages,
            temperature=max(0.0, min(1.5, float(temperature))),
        )
        latency_ms = int((time.perf_counter() - started) * 1000)
        content = response.choices[0].message.content
        if not content:
            raise OpenAIServiceError("OpenAI returned an empty response.", status_code=502)

        usage = getattr(response, "usage", None)
        return {
            "content": content.strip(),
            "model": settings.openai_model,
            "latency_ms": latency_ms,
            "total_tokens": getattr(usage, "total_tokens", None) if usage else None,
        }
    except OpenAIServiceError:
        raise
    except Exception as exc:
        raise _handle_openai_exception(exc)


def generate_conversation_title(first_message: str) -> str:
    """Create a clean, meaningful conversation title from the first user prompt."""
    cleaned = " ".join(first_message.strip().split())
    if not cleaned:
        return "New Chat"

    # Try generating a concise 3-6 word title via OpenAI if configured, else fallback cleanly
    if settings.is_api_key_configured:
        try:
            client = _get_client()
            resp = client.chat.completions.create(
                model=settings.openai_model,
                messages=[
                    {
                        "role": "system",
                        "content": "Generate a concise 3 to 6 word title for a chat starting with the following message. Return only the title without quotes or punctuation.",
                    },
                    {"role": "user", "content": cleaned[:300]},
                ],
                temperature=0.3,
                max_tokens=20,
            )
            title = (resp.choices[0].message.content or "").strip().strip('"\'')
            if title:
                return title[:60]
        except Exception:
            pass

    return (cleaned[:45] + "...") if len(cleaned) > 45 else cleaned


def verify_openai_connection() -> Tuple[bool, str, str]:
    """Verify that the OpenAI API key and model are valid and reachable.
    Returns (ok, status_code_label, message).
    """
    try:
        client = _get_client()
        client.chat.completions.create(
            model=settings.openai_model,
            messages=[{"role": "user", "content": "Say OK"}],
            max_tokens=5,
        )
        return True, "connected", "Successfully connected to OpenAI. Your chatbot is ready!"
    except OpenAIServiceError as exc:
        return False, exc.error_code, exc.message
    except Exception as exc:
        handled = _handle_openai_exception(exc)
        return False, handled.error_code, handled.message


def run_learning_tool(
    tool: str,
    input_text: str,
    target_language: str = "English",
    learning_level: str = "beginner",
    num_questions: int = 5,
    temperature: float = 0.5,
) -> Dict[str, Any]:
    """Execute one of the 5 AI Learning Tools using the official OpenAI SDK."""
    client = _get_client()
    text = input_text.strip()
    if not text:
        raise OpenAIServiceError("Input text cannot be empty.", status_code=400, error_code="bad_request")

    lang_note = (
        f"Write the explanation in {target_language} using its native script."
        if target_language and target_language.lower() != "auto"
        else ""
    )

    if tool == "explain_code":
        system_prompt = (
            f"You are an expert programming tutor (Level: {learning_level}). "
            "Analyze the provided code and respond in clean Markdown with these exact sections:\n"
            "1. **Program Purpose**\n"
            "2. **Core Logic**\n"
            "3. **Line-by-Line Explanation**\n"
            "4. **Expected Output** (with a sample input if applicable)\n"
            "5. **Time & Space Complexity**\n"
            f"{lang_note}"
        )
        user_prompt = f"Explain this code:\n\n```\n{text}\n```"
    elif tool == "quiz":
        count = max(3, min(10, int(num_questions)))
        system_prompt = (
            f"You are an engineering quiz generator (Level: {learning_level}). "
            f"Generate exactly {count} multiple-choice questions on the given topic. "
            "Return ONLY valid JSON matching this exact schema (no markdown fences, no extra prose):\n"
            '{"questions":[{"question":"...","options":["Option A","Option B","Option C","Option D"],"correct_index":0,"explanation":"..."}]}'
        )
        user_prompt = f"Topic: {text}"
    elif tool == "summarize":
        system_prompt = (
            "You are an academic summarizer. Summarize the provided text in clean Markdown with:\n"
            "1. **Short Summary**\n"
            "2. **Important Points** (bulleted)\n"
            "3. **Key Definitions**\n"
            "4. **Important Keywords**\n"
            f"{lang_note}"
        )
        user_prompt = text
    elif tool == "translate":
        dest = target_language if target_language and target_language.lower() != "auto" else "English"
        system_prompt = (
            f"You are an accurate multilingual translator. Translate the user's text naturally into {dest} "
            "using its native script. Preserve formatting and code blocks if any. Return only the translated text."
        )
        user_prompt = text
    elif tool == "study_notes":
        system_prompt = (
            f"You are an engineering professor creating structured exam study notes (Level: {learning_level}). "
            "Respond in clean Markdown with these sections:\n"
            "1. **Introduction**\n"
            "2. **Definitions**\n"
            "3. **Main Concepts**\n"
            "4. **Examples**\n"
            "5. **Advantages**\n"
            "6. **Disadvantages**\n"
            "7. **Applications**\n"
            "8. **Conclusion**\n"
            f"{lang_note}"
        )
        user_prompt = f"Generate comprehensive study notes for: {text}"
    else:
        raise OpenAIServiceError(f"Unsupported learning tool: {tool}", status_code=400, error_code="bad_request")

    started = time.perf_counter()
    try:
        response = client.chat.completions.create(
            model=settings.openai_model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=max(0.0, min(1.2, float(temperature))),
        )
        latency_ms = int((time.perf_counter() - started) * 1000)
        content = (response.choices[0].message.content or "").strip()
        if not content:
            raise OpenAIServiceError("OpenAI returned an empty response.", status_code=502)

        usage = getattr(response, "usage", None)
        result: Dict[str, Any] = {
            "tool": tool,
            "output": content,
            "model": settings.openai_model,
            "latency_ms": latency_ms,
            "total_tokens": getattr(usage, "total_tokens", None) if usage else None,
        }

        if tool == "quiz":
            cleaned_json = re.sub(r"^```(?:json)?\s*|\s*```$", "", content, flags=re.IGNORECASE | re.DOTALL).strip()
            try:
                parsed = json.loads(cleaned_json)
                if isinstance(parsed, dict) and isinstance(parsed.get("questions"), list):
                    result["quiz"] = parsed["questions"]
            except json.JSONDecodeError:
                result["quiz"] = None

        return result
    except OpenAIServiceError:
        raise
    except Exception as exc:
        raise _handle_openai_exception(exc)
