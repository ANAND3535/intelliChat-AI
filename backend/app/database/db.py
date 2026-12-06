import sqlite3
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from contextlib import contextmanager

from app.config import settings


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


@contextmanager
def get_connection():
    """Yield a SQLite connection with foreign keys enabled."""
    settings.database_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(settings.database_path))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Create database tables if they do not exist."""
    with get_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS conversations (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL DEFAULT 'New Chat',
                mode TEXT NOT NULL DEFAULT 'general',
                language TEXT NOT NULL DEFAULT 'auto',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS messages (
                id TEXT PRIMARY KEY,
                conversation_id TEXT NOT NULL,
                role TEXT NOT NULL CHECK(role IN ('user', 'assistant', 'system')),
                content TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
            );
            """
        )
        conn.execute(
            """
            CREATE INDEX IF NOT EXISTS idx_messages_conversation
            ON messages(conversation_id, created_at);
            """
        )


def create_conversation(
    title: str = "New Chat", mode: str = "general", language: str = "auto"
) -> Dict[str, Any]:
    """Create and return a new conversation record."""
    conv_id = str(uuid.uuid4())
    now = _utc_now_iso()
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO conversations (id, title, mode, language, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (conv_id, title, mode, language, now, now),
        )
    return {
        "id": conv_id,
        "title": title,
        "mode": mode,
        "language": language,
        "created_at": now,
        "updated_at": now,
    }


def list_conversations() -> List[Dict[str, Any]]:
    """Return all conversations ordered by most recently updated."""
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT c.id, c.title, c.mode, c.language, c.created_at, c.updated_at,
                   COUNT(m.id) AS message_count
            FROM conversations c
            LEFT JOIN messages m ON c.id = m.conversation_id
            GROUP BY c.id
            ORDER BY c.updated_at DESC
            """
        ).fetchall()
    return [dict(row) for row in rows]


def get_conversation(conversation_id: str) -> Optional[Dict[str, Any]]:
    """Fetch a single conversation along with its ordered messages."""
    with get_connection() as conn:
        conv_row = conn.execute(
            "SELECT * FROM conversations WHERE id = ?",
            (conversation_id,),
        ).fetchone()
        if not conv_row:
            return None

        msg_rows = conn.execute(
            """
            SELECT id, conversation_id, role, content, created_at
            FROM messages
            WHERE conversation_id = ?
            ORDER BY created_at ASC, rowid ASC
            """,
            (conversation_id,),
        ).fetchall()

    conv = dict(conv_row)
    conv["messages"] = [dict(m) for m in msg_rows]
    return conv


def update_conversation(
    conversation_id: str,
    title: Optional[str] = None,
    mode: Optional[str] = None,
    language: Optional[str] = None,
) -> Optional[Dict[str, Any]]:
    """Update conversation metadata and return the updated record."""
    existing = get_conversation(conversation_id)
    if not existing:
        return None

    new_title = title if title is not None else existing["title"]
    new_mode = mode if mode is not None else existing["mode"]
    new_language = language if language is not None else existing["language"]
    now = _utc_now_iso()

    with get_connection() as conn:
        conn.execute(
            """
            UPDATE conversations
            SET title = ?, mode = ?, language = ?, updated_at = ?
            WHERE id = ?
            """,
            (new_title, new_mode, new_language, now, conversation_id),
        )

    return get_conversation(conversation_id)


def delete_conversation(conversation_id: str) -> bool:
    """Delete a single conversation and its messages. Returns True if deleted."""
    with get_connection() as conn:
        cursor = conn.execute(
            "DELETE FROM conversations WHERE id = ?",
            (conversation_id,),
        )
        return cursor.rowcount > 0


def clear_conversation_messages(conversation_id: str) -> Optional[Dict[str, Any]]:
    """Clear messages of a single conversation without affecting others."""
    existing = get_conversation(conversation_id)
    if not existing:
        return None

    now = _utc_now_iso()
    with get_connection() as conn:
        conn.execute(
            "DELETE FROM messages WHERE conversation_id = ?",
            (conversation_id,),
        )
        conn.execute(
            """
            UPDATE conversations
            SET title = 'New Chat', updated_at = ?
            WHERE id = ?
            """,
            (now, conversation_id),
        )
    return get_conversation(conversation_id)


def add_message(conversation_id: str, role: str, content: str) -> Dict[str, Any]:
    """Append a message to a conversation and update its timestamp."""
    msg_id = str(uuid.uuid4())
    now = _utc_now_iso()
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO messages (id, conversation_id, role, content, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (msg_id, conversation_id, role, content, now),
        )
        conn.execute(
            "UPDATE conversations SET updated_at = ? WHERE id = ?",
            (now, conversation_id),
        )
    return {
        "id": msg_id,
        "conversation_id": conversation_id,
        "role": role,
        "content": content,
        "created_at": now,
    }


def delete_last_assistant_message(conversation_id: str) -> bool:
    """Remove the most recent assistant message for regeneration."""
    with get_connection() as conn:
        row = conn.execute(
            """
            SELECT id FROM messages
            WHERE conversation_id = ? AND role = 'assistant'
            ORDER BY created_at DESC, rowid DESC
            LIMIT 1
            """,
            (conversation_id,),
        ).fetchone()
        if not row:
            return False
        conn.execute("DELETE FROM messages WHERE id = ?", (row["id"],))
        return True
