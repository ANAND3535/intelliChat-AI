# IntelliChat AI – Faculty Demonstration & Viva Guide (BCS515B)

**Institution:** Angadi Institute of Technology and Management, Belagavi  
**Faculty:** Prof. Pooja K | **Subject:** Artificial Intelligence (`BCS515B`) | **Assignment 1 (25 Marks)**

---

## 5–7 Minute Live Demonstration Sequence

1. **Introduction to IntelliChat AI:** Open `http://127.0.0.1:5173/`, point out the green **`Backend & AI Connected`** status pill, dark theme, and 4 welcome suggestion cards.
2. **Ask a Question in English:** Click *"Explain Artificial Intelligence."* and ask a follow-up question to show context preservation and live token/latency telemetry.
3. **Switch to Kannada:** Select **Kannada** in the sidebar, type *"Explain Artificial Intelligence."* in English, and show the full Kannada (`ಕನ್ನಡ`) response.
4. **Switch to Hindi:** Select **Hindi**, type *"Explain Python programming."*, and show the Hindi (`हिन्दी`) response.
5. **Enable Education Assistant:** Toggle **Education Assistant** ON, choose **Beginner** level, and ask *"Explain Python loops with examples."*
6. **AI Learning Tools — Explain Code & Quiz:** Click **AI Learning Tools** in the sidebar -> paste a short Python snippet in **Explain Code** -> switch to **Generate Quiz**, generate 5 MCQs on *Machine Learning*, select answers, and click **Submit Quiz & Calculate Score**.
7. **Inline Translate & Voice:** Click **Translate** below an AI reply to view a separate Kannada/Hindi translation; demonstrate the **Microphone** (speech-to-text) and **Listen** (text-to-speech) buttons.
8. **Chat History & Download:** Refresh the page (`F5`) to prove SQLite persistence, then click **Download -> Markdown (.md)** or **Plain Text (.txt)**.
9. **Explain System Architecture:** Briefly walk through React Frontend -> FastAPI Backend -> `.env` (`python-dotenv`) -> OpenAI Python SDK -> SQLite.

---

## Core Viva Questions & Answers

### 1. Why did you place the OpenAI API key on the Python backend instead of calling the API directly from React?
Putting an API key in React (`JavaScript`) exposes it in the browser's network tab and compiled bundle, allowing anyone to steal it. Keeping `OPENAI_API_KEY` in `.env` on the Python FastAPI backend (loaded via `python-dotenv` and excluded by `.gitignore`) ensures the secret never leaves the server.

### 2. How does IntelliChat AI remember follow-up questions (conversational context)?
LLMs are stateless per HTTP request. In `backend/app/routes/chat.py` and `backend/app/services/openai_service.py`, we retrieve the conversation's previous `user` and `assistant` messages from SQLite, take a sliding window of the last 20 messages (`history[-20:]`), prepend the `system` prompt, and send the full list to `client.chat.completions.create(...)`.

### 3. How does Education Assistant Mode differ from General Mode?
When Education Assistant mode is toggled on, `_build_system_prompt("education", language)` injects a specialized academic tutor system prompt instructing the model to explain concepts in beginner-friendly language, include step-by-step dry runs, time/space complexity, well-commented Python/Java/DSA code, and exam preparation tips.

### 4. What does the `Temperature` slider in Settings do?
`temperature` (`0.0` to `1.2`) controls randomness in token sampling. Lower values (e.g., `0.2`) produce deterministic, factual answers ideal for coding and definitions; higher values (`0.8`–`1.2`) produce more varied and creative phrasing.

### 5. How is Multilingual Support (English, Hindi, Kannada) implemented?
The selected language from the sidebar is passed to `/api/chat` and appended to the system prompt (`"You MUST respond in <language>"`, or `"Detect the language of the user's latest message"` when set to `auto`). Speech recognition also maps `Hindi -> hi-IN` and `Kannada -> kn-IN`.

### 6. How does Voice-Based Interaction work?
- **Voice Input:** `useSpeechRecognition.js` uses the browser's native Web Speech API (`window.SpeechRecognition` / `window.webkitSpeechRecognition`) to transcribe speech into text, with a clear fallback message if the browser does not support it.
- **Voice Output:** `ChatMessage.jsx` uses `window.speechSynthesis` (**Listen** button) to read AI responses aloud.

### 7. How do you ensure clearing one conversation does not delete all chat history?
`POST /api/conversations/{id}/clear` executes `DELETE FROM messages WHERE conversation_id = ?` scoped strictly to that `conversation_id`, and resets only that conversation's title to `'New Chat'`. A `ConfirmModal` also asks for explicit user confirmation first.

### 8. How does SQLite maintain data integrity between conversations and messages?
In `backend/app/database/db.py`, `PRAGMA foreign_keys = ON;` is enabled on every connection, and `messages.conversation_id` has `FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE`. Deleting a conversation automatically removes its child messages.

### 9. How do you prove the AI responses are real and not hardcoded?
1. Each AI response displays live **model name, total token count (`response.usage.total_tokens`), and response latency (`ms`)** returned by the LLM API.
2. **Regenerate** produces a fresh completion from the model.
3. **Settings -> Test OpenAI Connection** performs a live API call (`GET /api/health/verify-openai`) and reports real status.

### 10. What happens if the backend is stopped or the API key is invalid?
- If the FastAPI server is offline, `frontend/src/services/api.js` catches the network/proxy error and displays `"Cannot connect to the backend. Please start the FastAPI server."` instead of a raw `"Failed to fetch"`.
- If the key is missing, invalid, or out of quota, `openai_service.py` translates `AuthenticationError` (401), `RateLimitError` (429), and `APIConnectionError` (503) into clear user-facing messages.
