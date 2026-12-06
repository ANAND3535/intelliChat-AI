import os
from pathlib import Path
from dotenv import load_dotenv

# Resolve project root (f:\IntelliChat-AI)
BASE_DIR = Path(__file__).resolve().parent.parent.parent.parent
ENV_PATH = BASE_DIR / ".env"
BACKEND_ENV_PATH = BASE_DIR / "backend" / ".env"


class Settings:
    """Application configuration loaded securely from .env on the backend."""

    def __init__(self):
        self.env_path: Path = ENV_PATH
        self.reload()

    def reload(self):
        # Load root .env first; fall back to backend/.env if root .env is absent
        if ENV_PATH.exists():
            load_dotenv(dotenv_path=ENV_PATH, override=True)
            self.env_path = ENV_PATH
        elif BACKEND_ENV_PATH.exists():
            load_dotenv(dotenv_path=BACKEND_ENV_PATH, override=True)
            self.env_path = BACKEND_ENV_PATH

        self.openai_api_key: str = os.getenv("OPENAI_API_KEY", "").strip()
        self.openai_base_url: str = os.getenv("OPENAI_BASE_URL", "").strip()
        self.openai_model: str = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip() or "gpt-4o-mini"
        self.backend_host: str = os.getenv("BACKEND_HOST", "127.0.0.1").strip()
        self.backend_port: int = int(os.getenv("BACKEND_PORT", "8000"))

        db_path_env = os.getenv("DATABASE_PATH", "intellichat.db").strip()
        db_path = Path(db_path_env)
        if not db_path.is_absolute():
            db_path = BASE_DIR / "backend" / db_path
        self.database_path: Path = db_path

    @property
    def is_api_key_configured(self) -> bool:
        """Check whether a non-placeholder OpenAI API key is present."""
        key = self.openai_api_key
        if not key:
            return False
        lowered = key.lower()
        placeholders = (
            "your_api_key_here",
            "your-api-key-here",
            "sk-your-",
            "replace_with",
        )
        if any(lowered.startswith(p) or lowered == p for p in placeholders):
            return False
        if lowered.startswith("your_"):
            return False
        return True


settings = Settings()
