import re
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import Response
from pydantic import BaseModel, Field

from app.config import settings
from app.database import db
from app.services.openai_service import (
    OpenAIServiceError,
    generate_chat_response,
    generate_conversation_title,
    run_learning_tool,
    verify_openai_connection,
)

router = APIRouter(prefix="/api", tags=["IntelliChat"])


class CreateConversationRequest(BaseModel):
    title: str = "New Chat"
    mode: str = Field(default="general", pattern="^(general|education)$")
    language: str = "auto"


class UpdateConversationRequest(BaseModel):
    title: Optional[str] = None
    mode: Optional[str] = Field(default=None, pattern="^(general|education)$")
    language: Optional[str] = None


class ChatRequest(BaseModel):
    conversation_id: Optional[str] = None
    message: str = Field(..., min_length=1, max_length=12000)
    mode: str = Field(default="general", pattern="^(general|education)$")
    language: str = "auto"
    learning_level: str = Field(default="beginner", pattern="^(beginner|intermediate|advanced)$")
    temperature: float = Field(default=0.7, ge=0.0, le=1.5)


class RegenerateRequest(BaseModel):
    conversation_id: str
    mode: str = Field(default="general", pattern="^(general|education)$")
    language: str = "auto"
    learning_level: str = Field(default="beginner", pattern="^(beginner|intermediate|advanced)$")
    temperature: float = Field(default=0.7, ge=0.0, le=1.5)


class LearningToolRequest(BaseModel):
    tool: str = Field(..., pattern="^(explain_code|quiz|summarize|translate|study_notes)$")
    input_text: str = Field(..., min_length=1, max_length=16000)
    target_language: str = "English"
    learning_level: str = Field(default="beginner", pattern="^(beginner|intermediate|advanced)$")
    num_questions: int = Field(default=5, ge=3, le=10)
    temperature: float = Field(default=0.5, ge=0.0, le=1.2)


@router.get("/health")
def health_check():
    """Return backend, database, and OpenAI configuration status (never exposing the key)."""
    settings.reload()
    return {
        "status": "ok",
        "backend_connected": True,
        "api_key_configured": settings.is_api_key_configured,
        "model": settings.openai_model,
        "database": "sqlite",
    }


@router.get("/health/verify-openai")
@router.post("/health/verify-openai")
def verify_openai():
    """Actively test the OpenAI API connection and billing status."""
    ok, status_label, message = verify_openai_connection()
    return {
        "ok": ok,
        "status": status_label,
        "api_key_configured": settings.is_api_key_configured,
        "model": settings.openai_model,
        "message": message,
    }


@router.get("/conversations")
def get_conversations():
    """List all saved conversations."""
    return {"conversations": db.list_conversations()}


@router.post("/conversations")
def create_conversation(payload: CreateConversationRequest):
    """Create a new empty conversation."""
    conv = db.create_conversation(
        title=payload.title.strip() or "New Chat",
        mode=payload.mode,
        language=payload.language,
    )
    conv["messages"] = []
    return conv


@router.get("/conversations/{conversation_id}")
def get_conversation(conversation_id: str):
    """Fetch a single conversation with all its messages."""
    conv = db.get_conversation(conversation_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return conv


@router.patch("/conversations/{conversation_id}")
def update_conversation(conversation_id: str, payload: UpdateConversationRequest):
    """Update conversation title, mode, or language."""
    conv = db.update_conversation(
        conversation_id=conversation_id,
        title=payload.title.strip() if payload.title is not None else None,
        mode=payload.mode,
        language=payload.language,
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return conv


@router.delete("/conversations/{conversation_id}")
def delete_conversation(conversation_id: str):
    """Delete a single conversation permanently."""
    deleted = db.delete_conversation(conversation_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return {"deleted": True, "conversation_id": conversation_id}


@router.post("/conversations/{conversation_id}/clear")
def clear_conversation(conversation_id: str):
    """Clear messages in a single conversation without deleting other conversations."""
    conv = db.clear_conversation_messages(conversation_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return conv


@router.get("/conversations/{conversation_id}/export")
def export_conversation(
    conversation_id: str,
    format: str = Query(default="md", pattern="^(txt|md)$"),
):
    """Download a conversation transcript in TXT or Markdown format."""
    conv = db.get_conversation(conversation_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")

    title = conv["title"] or "IntelliChat Conversation"
    created_date = conv["created_at"]
    try:
        dt = datetime.fromisoformat(created_date.replace("Z", "+00:00"))
        formatted_date = dt.strftime("%Y-%m-%d %H:%M UTC")
    except ValueError:
        formatted_date = created_date

    safe_slug = re.sub(r"[^a-zA-Z0-9_-]+", "_", title).strip("_") or "intellichat"
    filename = f"{safe_slug[:40]}.{format}"

    lines = []
    if format == "md":
        lines.append(f"# {title}")
        lines.append("")
        lines.append(f"- **Application:** IntelliChat AI")
        lines.append(f"- **Date:** {formatted_date}")
        lines.append(f"- **Mode:** {'Education Assistant' if conv['mode'] == 'education' else 'General AI'}")
        lines.append(f"- **Language:** {conv['language']}")
        lines.append("")
        lines.append("---")
        lines.append("")
        for msg in conv["messages"]:
            sender = "User" if msg["role"] == "user" else "IntelliChat AI"
            lines.append(f"### {sender}")
            lines.append("")
            lines.append(msg["content"])
            lines.append("")
    else:
        lines.append(f"IntelliChat AI - Conversation Transcript")
        lines.append(f"Title: {title}")
        lines.append(f"Date: {formatted_date}")
        lines.append(f"Mode: {'Education Assistant' if conv['mode'] == 'education' else 'General AI'}")
        lines.append(f"Language: {conv['language']}")
        lines.append("=" * 60)
        lines.append("")
        for msg in conv["messages"]:
            sender = "USER" if msg["role"] == "user" else "INTELLICHAT AI"
            lines.append(f"[{sender}]")
            lines.append(msg["content"])
            lines.append("-" * 40)
            lines.append("")

    content = "\n".join(lines)
    media_type = "text/markdown; charset=utf-8" if format == "md" else "text/plain; charset=utf-8"
    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post("/chat")
def send_chat_message(payload: ChatRequest):
    """Send a user message to OpenAI, persist both turns in SQLite, and return the AI reply."""
    user_text = payload.message.strip()
    if not user_text:
        raise HTTPException(status_code=400, detail="Message cannot be empty.")

    created_new = False
    if payload.conversation_id:
        conv = db.get_conversation(payload.conversation_id)
        if not conv:
            raise HTTPException(status_code=404, detail="Conversation not found.")
        db.update_conversation(
            payload.conversation_id, mode=payload.mode, language=payload.language
        )
    else:
        conv = db.create_conversation(
            title="New Chat", mode=payload.mode, language=payload.language
        )
        conv["messages"] = []
        created_new = True

    history_for_ai = [
        {"role": m["role"], "content": m["content"]} for m in conv["messages"]
    ] + [{"role": "user", "content": user_text}]

    try:
        ai_result = generate_chat_response(
            history=history_for_ai,
            mode=payload.mode,
            language=payload.language,
            temperature=payload.temperature,
            learning_level=payload.learning_level,
        )
    except OpenAIServiceError as exc:
        if created_new:
            db.delete_conversation(conv["id"])
        raise HTTPException(status_code=exc.status_code, detail=exc.message)

    user_msg = db.add_message(conv["id"], "user", user_text)
    assistant_msg = db.add_message(conv["id"], "assistant", ai_result["content"])
    assistant_msg["meta"] = {
        "model": ai_result["model"],
        "latency_ms": ai_result["latency_ms"],
        "total_tokens": ai_result["total_tokens"],
    }

    title = conv["title"]
    if len(conv["messages"]) == 0 or title == "New Chat":
        title = generate_conversation_title(user_text)
        db.update_conversation(conv["id"], title=title)

    return {
        "conversation_id": conv["id"],
        "title": title,
        "user_message": user_msg,
        "assistant_message": assistant_msg,
    }


@router.post("/chat/regenerate")
def regenerate_last_response(payload: RegenerateRequest):
    """Regenerate the latest assistant response for a conversation."""
    conv = db.get_conversation(payload.conversation_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")

    messages = conv["messages"]
    if not messages:
        raise HTTPException(status_code=400, detail="No messages to regenerate.")

    # Build history up to the last user message
    trimmed = list(messages)
    if trimmed[-1]["role"] == "assistant":
        trimmed.pop()

    if not trimmed or trimmed[-1]["role"] != "user":
        raise HTTPException(status_code=400, detail="No user prompt found to regenerate from.")

    history_for_ai = [{"role": m["role"], "content": m["content"]} for m in trimmed]

    try:
        ai_result = generate_chat_response(
            history=history_for_ai,
            mode=payload.mode,
            language=payload.language,
            temperature=payload.temperature,
            learning_level=payload.learning_level,
        )
    except OpenAIServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message)

    if messages[-1]["role"] == "assistant":
        db.delete_last_assistant_message(payload.conversation_id)

    assistant_msg = db.add_message(payload.conversation_id, "assistant", ai_result["content"])
    assistant_msg["meta"] = {
        "model": ai_result["model"],
        "latency_ms": ai_result["latency_ms"],
        "total_tokens": ai_result["total_tokens"],
    }
    return {
        "conversation_id": payload.conversation_id,
        "assistant_message": assistant_msg,
    }


@router.post("/tools/run")
def execute_learning_tool(payload: LearningToolRequest):
    """Run one of the 5 AI Learning Tools (explain_code, quiz, summarize, translate, study_notes)."""
    try:
        return run_learning_tool(
            tool=payload.tool,
            input_text=payload.input_text,
            target_language=payload.target_language,
            learning_level=payload.learning_level,
            num_questions=payload.num_questions,
            temperature=payload.temperature,
        )
    except OpenAIServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message)
