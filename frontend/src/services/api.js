const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw err;
    }
    const networkErr = new Error(
      'Cannot connect to the backend. Please start the FastAPI server.'
    );
    networkErr.code = 'BACKEND_UNAVAILABLE';
    throw networkErr;
  }

  if (!response.ok) {
    let errorMessage = '';
    let hasJsonDetail = false;
    try {
      const data = await response.json();
      if (data?.detail) {
        errorMessage = data.detail;
        hasJsonDetail = true;
      }
    } catch {
      // Non-JSON error (often returned by Vite proxy when FastAPI backend is offline)
    }

    if (!hasJsonDetail && (response.status >= 500 || response.status === 0)) {
      const backendErr = new Error(
        'Cannot connect to the backend. Please start the FastAPI server.'
      );
      backendErr.status = response.status;
      backendErr.code = 'BACKEND_UNAVAILABLE';
      throw backendErr;
    }

    const err = new Error(
      errorMessage || response.statusText || `Request failed (${response.status})`
    );
    err.status = response.status;
    throw err;
  }

  return response.json();
}

export const api = {
  getHealth: () => request('/health'),

  verifyOpenAI: () => request('/health/verify-openai'),

  listConversations: () => request('/conversations'),

  createConversation: (payload = {}) =>
    request('/conversations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getConversation: (conversationId) =>
    request(`/conversations/${conversationId}`),

  updateConversation: (conversationId, payload) =>
    request(`/conversations/${conversationId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteConversation: (conversationId) =>
    request(`/conversations/${conversationId}`, {
      method: 'DELETE',
    }),

  clearConversation: (conversationId) =>
    request(`/conversations/${conversationId}/clear`, {
      method: 'POST',
    }),

  sendMessage: ({
    conversationId,
    message,
    mode,
    language,
    learningLevel,
    temperature,
    signal,
  }) =>
    request('/chat', {
      method: 'POST',
      body: JSON.stringify({
        conversation_id: conversationId || null,
        message,
        mode,
        language,
        learning_level: learningLevel || 'beginner',
        temperature,
      }),
      signal,
    }),

  regenerateResponse: ({
    conversationId,
    mode,
    language,
    learningLevel,
    temperature,
    signal,
  }) =>
    request('/chat/regenerate', {
      method: 'POST',
      body: JSON.stringify({
        conversation_id: conversationId,
        mode,
        language,
        learning_level: learningLevel || 'beginner',
        temperature,
      }),
      signal,
    }),

  runLearningTool: ({
    tool,
    inputText,
    targetLanguage = 'English',
    learningLevel = 'beginner',
    numQuestions = 5,
    temperature = 0.5,
  }) =>
    request('/tools/run', {
      method: 'POST',
      body: JSON.stringify({
        tool,
        input_text: inputText,
        target_language: targetLanguage,
        learning_level: learningLevel,
        num_questions: numQuestions,
        temperature,
      }),
    }),

  getExportUrl: (conversationId, format = 'md') =>
    `${API_BASE}/conversations/${conversationId}/export?format=${format}`,
};
