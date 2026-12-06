# IntelliChat AI – Intelligent Chatbot Using OpenAI API

**Course:** Artificial Intelligence (BCS515B) — 5th Semester Assignment  
**Application:** Full-Stack Intelligent AI Chatbot & Education Assistant

IntelliChat AI is a full-stack conversational AI web application built with **React, Vite, Tailwind CSS**, **Python (FastAPI)**, **SQLite**, and the **official OpenAI Python SDK**. It supports context-aware multi-turn conversations, an **Education Assistant** tutor mode, **Voice-Based Interaction** (Web Speech API), **Multilingual Support** (English, Hindi, Kannada, Tamil, Telugu, Spanish, French, German, and auto-detect), persistent **Chat History**, safe **Clear Conversation** with confirmation, and **Download Conversation** (`.md` / `.txt`).

---

## Features

- **Real OpenAI API Integration:** Uses the official `openai` Python SDK (`Chat Completions API`) with `python-dotenv` loading `OPENAI_API_KEY` and `OPENAI_MODEL` securely on the backend.
- **Education Assistant Mode & Levels:** Tailored academic tutor mode with **Beginner**, **Intermediate**, and **Advanced** levels for Python, Java, DSA, AI/ML, DBMS, CN, OS, and 5/8/10-mark exam preparation.
- **5 AI Learning Tools:** Dedicated modal for **Explain Code**, **Generate Quiz** (interactive MCQs with automatic score calculation), **Summarize Text**, **Translate Text**, and **Generate Study Notes**.
- **Inline Response Translate & Two-Way Voice:** Translate any AI reply in-place without overwriting the original, plus Web Speech API microphone input and **Listen** read-aloud output.
- **Multilingual Support:** Communicate in English, Hindi, Kannada, or auto-detected languages.
- **Persistent Chat History (SQLite):** Conversations and messages are stored in `backend/intellichat.db` and persist across page refreshes.
- **Clear & Delete Confirmation:** Clearing the current conversation only clears its messages without affecting other saved conversations, guarded by a confirmation modal.
- **Download Transcripts:** Export any conversation in Markdown (`.md`) or Plain Text (`.txt`) format with title, date, mode, language, and full message history.
- **Modern UI/UX:** Dark theme by default with Light/Dark toggle, Markdown rendering, syntax-highlighted code blocks with copy buttons, copy response, regenerate response, stop generation, and responsive mobile drawer.

---

## Project Structure

```text
IntelliChat-AI/
├── backend/
│   ├── app/
│   │   ├── config/
│   │   │   ├── __init__.py
│   │   │   └── settings.py          # Loads .env via python-dotenv
│   │   ├── database/
│   │   │   ├── __init__.py
│   │   │   └── db.py                # SQLite schema & CRUD operations
│   │   ├── routes/
│   │   │   ├── __init__.py
│   │   │   └── chat.py              # FastAPI endpoints (/api/chat, /api/conversations, etc.)
│   │   └── services/
│   │       ├── __init__.py
│   │       └── openai_service.py    # Official OpenAI SDK integration & error handling
│   ├── main.py                      # FastAPI entry point
│   └── requirements.txt             # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── components/              # Sidebar, WelcomeScreen, ChatMessage, ChatInput, Modals
│   │   ├── hooks/                   # useSpeechRecognition.js
│   │   ├── services/                # api.js
│   │   ├── styles/                  # index.css (Tailwind CSS v4)
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .env                             # Local secrets (excluded by .gitignore)
├── .env.example                     # Environment variable template
├── .gitignore
├── PROJECT_REPORT.md                # BCS515B College Assignment Report
└── README.md
```

---

## Prerequisites

- **Python 3.10+** (verified on Python 3.14.6)
- **Node.js 18+** & **npm** (verified on Node v24.19.0, npm 11.17.0)
- **OpenAI API Key** from [OpenAI Platform](https://platform.openai.com/api-keys) with active API billing/credits

---

## Environment Configuration (`.env`)

1. Copy `.env.example` to `.env` in the project root (if `.env` does not already exist):
   ```powershell
   Copy-Item .env.example .env
   ```
2. Open `.env` and set your real OpenAI API key:
   ```env
   OPENAI_API_KEY=sk-your-real-openai-api-key
   OPENAI_MODEL=gpt-4o-mini
   BACKEND_HOST=127.0.0.1
   BACKEND_PORT=8000
   DATABASE_PATH=intellichat.db
   ```
3. **Security Note:** `.env` is listed in `.gitignore` and is **never** committed or exposed to the frontend. If `OPENAI_API_KEY` is missing or billing is inactive, IntelliChat AI will display clear setup/billing instructions in the UI and Settings modal.

---

## Installation & Running the Application

### 1. Backend Setup (FastAPI + SQLite + OpenAI SDK)

```powershell
# Create virtual environment (if not already created)
python -m venv backend\.venv

# Install backend dependencies
backend\.venv\Scripts\pip.exe install -r backend\requirements.txt

# Start the FastAPI backend server
backend\.venv\Scripts\python.exe -m uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8000 --reload
```

Backend API will be available at: `http://127.0.0.1:8000` (Swagger docs at `http://127.0.0.1:8000/docs`).

### 2. Frontend Setup (React + Vite + Tailwind CSS)

Open a second terminal in `f:\IntelliChat-AI`:

```powershell
# Install frontend dependencies
npm --prefix frontend install

# Start the Vite development server
npm --prefix frontend run dev
```

Frontend will be available at: `http://127.0.0.1:5173/` (or `http://localhost:5173/`).

---

## Faculty Demonstration Guide (BCS515B Evaluation)

1. **Verify Backend & API Connection:**
   - Open `http://127.0.0.1:5173/` in Chrome or Edge.
   - Click **Settings & API Status** in the bottom-left sidebar and click **Test OpenAI Connection** to show live verification against OpenAI.
2. **Welcome Screen & General AI Chat:**
   - Show the welcome screen and click one of the 4 suggestion cards (e.g., *"Explain Artificial Intelligence."*).
   - Ask a follow-up question (e.g., *"Give me a real-world example of it"*) to demonstrate conversational context preservation.
3. **Education Assistant Mode:**
   - Toggle **Education Assistant** ON in the left sidebar.
   - Ask a technical/academic question (e.g., *"Explain Binary Search in Python with time complexity"*), showing Markdown formatting, syntax-highlighted code blocks, and the **Copy code** button.
4. **Voice-Based Interaction:**
   - Click the **Microphone** icon, speak a question, and send the recognized transcript.
5. **Multilingual Support:**
   - Switch the language dropdown to **Hindi** or **Kannada** (or type in those languages) and ask a question to demonstrate multilingual responses.
6. **Chat History, Clear, & Download:**
   - Refresh the browser page (`F5`) to show SQLite persistence.
   - Click **Download -> Markdown (.md)** or **Plain Text (.txt)** to export the transcript.
   - Click **Clear** and confirm in the modal to show that only the active conversation is cleared while other sidebar conversations remain intact.
