<div align="center">

# ANGADI INSTITUTE OF TECHNOLOGY AND MANAGEMENT, BELAGAVI

### Department of Computer Science & Engineering

---

## ASSIGNMENT – 1 REPORT

### **IntelliChat AI – Intelligent Multilingual Educational Chatbot Using OpenAI API**

| Field                | Details                             |
| :------------------- | :---------------------------------- |
| **Course / Subject** | Artificial Intelligence (`BCS515B`) |
| **Semester**         | 5th Semester B.E.                   |
| **Assignment**       | Assignment 1 (Maximum Marks: 25)    |
| **Submitted By**     | `[Your Name]` (`[Your USN]`)        |
| **Submitted To**     | **Prof. Pooja K**                   |
| **Assignment Date**  | 23 November 2026                    |

</div>

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [Problem Statement](#2-problem-statement)
3. [Objectives](#3-objectives)
4. [System Architecture](#4-system-architecture)
5. [Tools and Technologies Used](#5-tools-and-technologies-used)
6. [Implementation Details](#6-implementation-details)
7. [Results and Screenshots](#7-results-and-screenshots)
8. [Conclusion & Future Scope](#8-conclusion--future-scope)
9. [References](#9-references)

---

## Abstract

**IntelliChat AI** is a full-stack conversational Artificial Intelligence web application developed to demonstrate practical integration of Large Language Models (LLMs) using the official **OpenAI Python SDK**. Built with **React 18, Vite 6, Tailwind CSS v4** on the frontend and **Python FastAPI + SQLite** on the backend, the system accepts user queries, preserves multi-turn conversational context, and generates structured, beginner-friendly responses. Beyond core chat functionality, IntelliChat AI implements an **Education Assistant** mode (with Beginner, Intermediate, and Advanced levels), **5 AI Learning Tools** (Explain Code, Interactive Quiz Generator with Score Calculation, Summarize Text, Translate Text, and Study Notes), **Multilingual Support** (English, Kannada, Hindi, Tamil, Telugu, and Auto-Detect), **Two-Way Voice Interaction** (Speech-to-Text and Read Aloud), **Persistent SQLite Chat History**, **Confirmation-Guarded Clear Conversation**, and **Transcript Export** (`.md` and `.txt`).

---

## 1. Introduction

Artificial Intelligence (AI) and Natural Language Processing (NLP) have transformed how humans interact with software systems. Modern conversational AI assistants powered by Large Language Models (LLMs) can understand natural queries, maintain context across follow-up questions, explain complex technical concepts, and generate code in multiple programming languages.

**IntelliChat AI** is designed as an intelligent, multilingual learning companion for engineering students. Unlike traditional rule-based chatbots that rely on rigid keyword matching or hardcoded replies, IntelliChat AI communicates with real LLM inference endpoints through a secure Python backend, storing all conversations persistently in an SQLite database and presenting formatted Markdown and syntax-highlighted code in a modern, responsive user interface.

---

## 2. Problem Statement

Conventional student chatbot mini-projects often suffer from critical architectural and usability limitations:

1. **Static / Hardcoded Logic:** Rule-based chatbots cannot handle open-ended questions or preserve conversational context across follow-up turns.
2. **Insecure Credential Handling:** Embedding API keys inside frontend JavaScript exposes secret credentials in browser developer tools and version control.
3. **Limited Educational & Regional Utility:** Engineering students require structured explanations (code walkthroughs, complexity analysis, MCQs, and 5/8/10-mark exam notes) as well as regional language support (**Kannada**, **Hindi**, **Tamil**, **Telugu**) and voice accessibility.
4. **Lack of Persistence & Portability:** Without database storage and transcript export, learners lose study sessions on page refresh and cannot save notes for exam revision.

---

## 3. Objectives

The primary objectives of this assignment are:

1. **Real OpenAI SDK Integration:** Integrate the official `openai` Python SDK on the backend, loading `OPENAI_API_KEY` and `OPENAI_MODEL` securely from `.env` using `python-dotenv`.
2. **Context-Aware Multi-Turn Conversations:** Maintain a sliding context window of recent messages in SQLite so follow-up questions are answered accurately.
3. **Domain-Specific Education Assistant:** Provide Beginner, Intermediate, and Advanced academic tutoring for Python, Java, DSA, AI/ML, DBMS, CN, OS, and exam preparation.
4. **Multilingual Support:** Enable full AI-generated responses in English, Kannada (`ಕನ್ನಡ`), Hindi (`हिन्दी`), Tamil (`தமிழ்`), and Telugu (`తెలుగు`), plus inline translation of any AI reply.
5. **AI Learning Tools:** Implement dedicated tools for Code Explanation, Interactive Quiz Generation (with score calculation), Text Summarization, Translation, and Study Notes.
6. **Voice & Transcript Management:** Support browser-based speech-to-text, text-to-speech, persistent chat history search, safe per-conversation clearing, and `.md`/`.txt` downloads.

---

## 4. System Architecture

IntelliChat AI follows a clean 4-tier client-server architecture separating presentation, API orchestration, LLM inference, and persistent storage.

### 4.1 High-Level Architecture Diagram

```mermaid
flowchart TD
    User["Student / User (Browser)"] -->|Text / Voice Input| UI["React 18 + Vite + Tailwind Frontend"]
    UI -->|HTTP JSON /api/*| API["Python FastAPI Backend (Uvicorn)"]
    API -->|Loads Secrets| ENV[".env via python-dotenv"]
    API -->|CRUD & History| DB["SQLite Database (intellichat.db)"]
    API -->|Chat Completions SDK| OAI["Official OpenAI Python SDK"]
    OAI -->|HTTPS Inference| LLM["OpenAI / OpenAI-Compatible Endpoint"]
    LLM -->|Reply + Token Usage| API
    API -->|JSON + Telemetry| UI
```

### 4.2 Multi-Turn Chat Sequence Diagram

```mermaid
sequenceDiagram
    participant U as User
    participant F as React Frontend
    participant B as FastAPI Backend
    participant D as SQLite DB
    participant L as OpenAI SDK / LLM

    U->>F: Enters question or speaks via Mic
    F->>B: POST /api/chat (conversation_id, message, mode, language, learning_level, temperature)
    B->>D: Fetch previous messages for conversation_id
    B->>B: Build System Prompt (Mode + Level + Language) + Last 20 Messages
    B->>L: client.chat.completions.create(...)
    L-->>B: Assistant Reply + Token Usage + Latency
    B->>D: Persist User & Assistant messages
    B-->>F: Return message + meta (model, total_tokens, latency_ms)
    F-->>U: Render Markdown, Syntax Highlighting & Telemetry
```

### 4.3 Database Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    CONVERSATIONS ||--o{ MESSAGES : contains
    CONVERSATIONS {
        TEXT id PK
        TEXT title
        TEXT mode
        TEXT language
        TEXT created_at
        TEXT updated_at
    }
    MESSAGES {
        TEXT id PK
        TEXT conversation_id FK
        TEXT role
        TEXT content
        TEXT created_at
    }
```

---

## 5. Tools and Technologies Used

| Layer                  | Technology / Library                                       | Purpose                                                                   |
| :--------------------- | :--------------------------------------------------------- | :------------------------------------------------------------------------ |
| **Frontend Framework** | React 18, Vite 6                                           | Modular Single-Page Application (SPA) and fast bundling                   |
| **Styling & Icons**    | Tailwind CSS v4, Lucide React                              | Dark theme default, eye-friendly matte Light theme, responsive UI         |
| **Markdown & Code**    | `react-markdown`, `remark-gfm`, `react-syntax-highlighter` | Rich Markdown formatting and syntax-highlighted code with Copy            |
| **Voice APIs**         | Web Speech API (`SpeechRecognition`, `speechSynthesis`)    | Microphone speech-to-text input and Read Aloud audio playback             |
| **Backend Framework**  | Python 3.14, FastAPI, Uvicorn, Pydantic v2                 | REST API, schema validation, CORS, and OpenAPI docs (`/docs`)             |
| **AI Integration**     | Official `openai` Python SDK                               | Chat Completions API with configurable `OPENAI_MODEL` & `OPENAI_BASE_URL` |
| **Security / Config**  | `python-dotenv`, `.gitignore`                              | Secure backend `.env` loading; secrets excluded from Git & browser        |
| **Database**           | SQLite (`sqlite3`)                                         | Persistent local relational storage with `PRAGMA foreign_keys = ON`       |

---

## 6. Implementation Details

### 6.1 Secure Environment & OpenAI SDK Integration

- `backend/app/config/settings.py` resolves the project root (`BASE_DIR`) and loads `.env` using `python-dotenv`.
- `OPENAI_API_KEY` is validated against empty or placeholder strings and is **never** sent to the frontend.
- `backend/app/services/openai_service.py` initializes `OpenAI(api_key=..., base_url=..., timeout=45.0)` and translates `AuthenticationError` (401), `RateLimitError` (429), `APIConnectionError` (503), and `APITimeoutError` (504) into clear user-facing messages.

### 6.2 Multilingual Prompt Engineering & Context Window

- `_build_system_prompt(mode, language, learning_level)` dynamically enforces the selected response language using native script (e.g., `ಕನ್ನಡ` for Kannada, `हिन्दी` for Hindi), even when the user writes their prompt in English.
- `generate_chat_response()` sends the system prompt plus a sliding window of the latest 20 messages (`history[-20:]`), and returns `model`, `total_tokens`, and `latency_ms` telemetry.

### 6.3 Education Assistant & AI Learning Tools

- **Education Assistant Mode:** Supports **Beginner**, **Intermediate**, and **Advanced** levels for Python, Java, DSA, AI/ML, DBMS, CN, OS, and 5/8/10-mark exam answers.
- **5 AI Learning Tools (`POST /api/tools/run`):**
  1. **Explain Code:** Program Purpose, Core Logic, Line-by-Line Explanation, Output, Time/Space Complexity.
  2. **Generate Quiz:** Returns structured JSON MCQs rendered with interactive answer selection and automatic score calculation.
  3. **Summarize Text:** Short summary, bulleted points, key definitions, and keywords.
  4. **Translate Text & Inline Translate:** Translates text or individual AI responses without overwriting the original.
  5. **Generate Study Notes:** 8-section structured exam notes.

### 6.4 REST API Endpoints (`backend/app/routes/chat.py`)

| Method & Path                                  | Description                                                                    |
| :--------------------------------------------- | :----------------------------------------------------------------------------- |
| `GET /api/health`                              | Backend connectivity, SQLite status, model name, and `api_key_configured` flag |
| `GET / POST /api/health/verify-openai`         | Live test of the configured LLM endpoint                                       |
| `GET / POST /api/conversations`                | List all conversations or create a new conversation                            |
| `GET / PATCH / DELETE /api/conversations/{id}` | Retrieve, update metadata, or delete a conversation                            |
| `POST /api/conversations/{id}/clear`           | Clear messages of one conversation without affecting others                    |
| `GET /api/conversations/{id}/export`           | Export transcript in `.md` or `.txt` format                                    |
| `POST /api/chat`                               | Send prompt, call LLM, persist both turns, auto-title new chats                |
| `POST /api/chat/regenerate`                    | Regenerate the latest assistant response                                       |
| `POST /api/tools/run`                          | Execute any of the 5 AI Learning Tools                                         |

---

## 7. Results and Screenshots

### 7.1 Verified Test Results

| Test Case                       | Verification Method                                  | Observed Result                                                                      |
| :------------------------------ | :--------------------------------------------------- | :----------------------------------------------------------------------------------- |
| **Frontend Production Build**   | `npm --prefix frontend run build`                    | Passed (`vite v6.4.6`, clean bundle in `dist/`)                                      |
| **Backend Health & Proxy**      | `GET http://127.0.0.1:5173/api/health`               | Passed (`200 OK`, `backend_connected: true`, `api_key_configured: true`)             |
| **Live Connection Test**        | `GET http://127.0.0.1:5173/api/health/verify-openai` | Passed (`ok: true`, `"Successfully connected to OpenAI. Your chatbot is ready!"`)    |
| **English & Follow-Up Context** | `POST /api/chat`                                     | Passed (Context preserved across follow-up turns with live token/latency telemetry)  |
| **Kannada (English Prompt)**    | `POST /api/chat` (`language: "Kannada"`)             | Passed (`**ಕೃತಕ ಬುದ್ಧಿಮತ್ತೆ (Artificial Intelligence)**...` in Kannada script)       |
| **Hindi (English Prompt)**      | `POST /api/chat` (`language: "Hindi"`)               | Passed (`पायथन एक उच्च-स्तरीय, इंटरप्रेटेड प्रोग्रामिंग भाषा है...` in Hindi script) |
| **Education Assistant**         | `POST /api/chat` (`mode: "education"`, `beginner`)   | Passed (Structured beginner-friendly explanation with examples)                      |
| **Explain Code & Quiz Tools**   | `POST /api/tools/run` (`explain_code`, `quiz`)       | Passed (5-section code breakdown and 3 interactive JSON MCQs generated)              |
| **Clear Isolation & Export**    | `POST .../clear` & `GET .../export?format=md\|txt`   | Passed (Single conversation cleared; `.md` and `.txt` transcripts downloaded)        |

### 7.2 Application Screenshots

![IntelliChat AI Desktop Interface](screenshots/01_welcome_desktop.png)
_Figure 1: IntelliChat AI Desktop Welcome Screen showing Live `Backend & AI Connected` Status, Chat History, AI Learning Tools, and Suggestion Cards._

![Education Assistant Response](screenshots/02_education_code_chat.png)
_Figure 2: Education Assistant (Beginner Level) Response with Formatted Tables, Code Examples, Voice/Translate Controls, and Live Token/Latency Telemetry._

![Multilingual Kannada Response](screenshots/03_multilingual_kannada.png)
_Figure 3: Multilingual Support — Complete AI Explanation Generated in Native Kannada Script (`ಕನ್ನಡ`) from an English Prompt._

![AI Learning Tools Quiz](screenshots/04_ai_learning_tools_quiz.png)
_Figure 4: AI Learning Tools Modal — Interactive Machine Learning MCQ Quiz with Explanations and Automatic Score Evaluation._

![Settings Connected Status](screenshots/05_settings_connected.png)
_Figure 5: Settings & Preferences Modal confirming Live Backend and OpenAI SDK Connection Status._

![IntelliChat AI Mobile Responsive View](screenshots/mobile_view.png)
_Figure 6: IntelliChat AI Responsive Mobile Layout (390×844)._

---

## 8. Conclusion & Future Scope

**IntelliChat AI** successfully satisfies all requirements of **BCS515B Assignment 1**. It demonstrates secure backend integration of the official OpenAI Python SDK, persistent SQLite conversation management, context-aware multi-turn dialogue, Education Assistant mode with three learning levels, 5 interactive AI Learning Tools, Kannada/Hindi multilingual support, two-way voice interaction, and clean transcript export.

**Future Scope:**

1. Server-Sent Events (SSE) for real-time word-by-word token streaming.
2. Retrieval-Augmented Generation (RAG) for querying uploaded PDF lecture notes.
3. Multi-user authentication for personalized cloud-synced study workspaces.

---

## 9. References

1. OpenAI Python SDK Documentation — https://platform.openai.com/docs
2. FastAPI Framework Documentation — https://fastapi.tiangolo.com/
3. React & Vite Documentation — https://react.dev/ | https://vite.dev/
4. Web Speech API (MDN) — https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API
