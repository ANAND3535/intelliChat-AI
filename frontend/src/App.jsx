import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Download,
  Eraser,
  GraduationCap,
  Menu,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react';
import { api } from './services/api';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { Sidebar } from './components/Sidebar';
import { WelcomeScreen } from './components/WelcomeScreen';
import { ChatMessage } from './components/ChatMessage';
import { ChatInput } from './components/ChatInput';
import { ConfirmModal } from './components/ConfirmModal';
import { SettingsModal } from './components/SettingsModal';
import { LearningToolsModal } from './components/LearningToolsModal';

export default function App() {
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('intellichat_theme');
    return saved ? saved === 'dark' : true;
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [learningToolsOpen, setLearningToolsOpen] = useState(false);
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);

  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(() =>
    localStorage.getItem('intellichat_active_conv') || null
  );
  const [activeTitle, setActiveTitle] = useState('New Chat');
  const [messages, setMessages] = useState([]);

  const [mode, setMode] = useState(() => localStorage.getItem('intellichat_mode') || 'general');
  const [learningLevel, setLearningLevel] = useState(
    () => localStorage.getItem('intellichat_level') || 'beginner'
  );
  const [language, setLanguage] = useState(() => localStorage.getItem('intellichat_lang') || 'auto');
  const [temperature, setTemperature] = useState(() => {
    const saved = parseFloat(localStorage.getItem('intellichat_temp'));
    return Number.isNaN(saved) ? 0.7 : saved;
  });
  const [userName, setUserName] = useState(
    () => localStorage.getItem('intellichat_user') || 'Engineering Student'
  );

  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [apiError, setApiError] = useState('');
  const [healthStatus, setHealthStatus] = useState(null);
  const [openaiTestResult, setOpenaiTestResult] = useState(null);

  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    type: null, // 'clear' | 'delete'
    targetConv: null,
  });

  const abortControllerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const downloadMenuRef = useRef(null);

  // Apply dark/light theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('intellichat_theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    localStorage.setItem('intellichat_mode', mode);
  }, [mode]);

  useEffect(() => {
    localStorage.setItem('intellichat_level', learningLevel);
  }, [learningLevel]);

  useEffect(() => {
    localStorage.setItem('intellichat_lang', language);
  }, [language]);

  useEffect(() => {
    localStorage.setItem('intellichat_temp', String(temperature));
  }, [temperature]);

  useEffect(() => {
    localStorage.setItem('intellichat_user', userName);
  }, [userName]);

  useEffect(() => {
    if (activeConversationId) {
      localStorage.setItem('intellichat_active_conv', activeConversationId);
    } else {
      localStorage.removeItem('intellichat_active_conv');
    }
  }, [activeConversationId]);

  // Close download dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (downloadMenuRef.current && !downloadMenuRef.current.contains(e.target)) {
        setDownloadMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const refreshHealth = useCallback(async () => {
    try {
      const data = await api.getHealth();
      setHealthStatus({ ...data, backend_connected: true });
      return data;
    } catch (err) {
      setHealthStatus({
        backend_connected: false,
        api_key_configured: false,
        error:
          err.message ||
          'Cannot connect to the backend. Please start the FastAPI server.',
      });
      return null;
    }
  }, []);

  const loadConversations = useCallback(async () => {
    try {
      const data = await api.listConversations();
      setConversations(data.conversations || []);
    } catch {
      // Handled by health/error banner if backend is unreachable
    }
  }, []);

  const loadConversationDetails = useCallback(async (convId) => {
    if (!convId) return;
    try {
      const conv = await api.getConversation(convId);
      setActiveConversationId(conv.id);
      setActiveTitle(conv.title || 'New Chat');
      setMessages(conv.messages || []);
      if (conv.mode) setMode(conv.mode);
      if (conv.language) setLanguage(conv.language);
      setApiError('');
    } catch {
      setActiveConversationId(null);
      setActiveTitle('New Chat');
      setMessages([]);
    }
  }, []);

  // Initial load: check backend health and verify OpenAI connection if key is configured
  useEffect(() => {
    (async () => {
      const health = await refreshHealth();
      if (health?.api_key_configured) {
        try {
          const verifyRes = await api.verifyOpenAI();
          setOpenaiTestResult({
            ...verifyRes,
            testedAt: new Date().toLocaleTimeString(),
          });
        } catch {
          // Handled via Settings / banner if needed
        }
      }
    })();
    loadConversations();
    if (activeConversationId) {
      loadConversationDetails(activeConversationId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isGenerating]);

  const {
    isSupported: isSpeechSupported,
    isListening,
    speechError,
    clearSpeechError,
    startListening,
    stopListening,
  } = useSpeechRecognition({
    language,
    onResult: (transcript) => {
      setInput(transcript);
    },
  });

  const handleNewChat = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setActiveConversationId(null);
    setActiveTitle('New Chat');
    setMessages([]);
    setApiError('');
    setIsGenerating(false);
  };

  const handleSendMessage = async (overrideText) => {
    const text = (typeof overrideText === 'string' ? overrideText : input).trim();
    if (!text || isGenerating) return;

    if (isListening) stopListening();
    setApiError('');
    if (typeof overrideText !== 'string') setInput('');

    // Optimistically render user message immediately
    const tempUserMsg = {
      id: `temp-user-${Date.now()}`,
      role: 'user',
      content: text,
      created_at: new Date().toISOString(),
    };
    const previousMessages = messages;
    setMessages((prev) => [...prev, tempUserMsg]);
    setIsGenerating(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await api.sendMessage({
        conversationId: activeConversationId,
        message: text,
        mode,
        language,
        learningLevel,
        temperature,
        signal: controller.signal,
      });

      setActiveConversationId(res.conversation_id);
      setActiveTitle(res.title || 'New Chat');
      setMessages([...previousMessages, res.user_message, res.assistant_message]);
      await loadConversations();
    } catch (err) {
      if (err.name === 'AbortError') {
        setMessages(previousMessages);
        setInput(text);
      } else {
        setMessages(previousMessages);
        setInput(text);
        setApiError(
          err.message ||
            'Failed to get a response from OpenAI API. Check your backend and .env configuration.'
        );
      }
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  const handleRegenerate = async () => {
    if (!activeConversationId || isGenerating) return;
    setApiError('');
    setIsGenerating(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await api.regenerateResponse({
        conversationId: activeConversationId,
        mode,
        language,
        learningLevel,
        temperature,
        signal: controller.signal,
      });

      setMessages((prev) => {
        const updated = [...prev];
        if (updated.length > 0 && updated[updated.length - 1].role === 'assistant') {
          updated.pop();
        }
        updated.push(res.assistant_message);
        return updated;
      });
    } catch (err) {
      if (err.name !== 'AbortError') {
        setApiError(err.message || 'Could not regenerate response.');
      }
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  const handleConfirmAction = async () => {
    if (confirmState.type === 'clear' && activeConversationId) {
      try {
        await api.clearConversation(activeConversationId);
        setMessages([]);
        setActiveTitle('New Chat');
        await loadConversations();
      } catch (err) {
        setApiError(err.message || 'Failed to clear conversation.');
      }
    } else if (confirmState.type === 'delete' && confirmState.targetConv) {
      try {
        const targetId = confirmState.targetConv.id;
        await api.deleteConversation(targetId);
        if (targetId === activeConversationId) {
          handleNewChat();
        }
        await loadConversations();
      } catch (err) {
        setApiError(err.message || 'Failed to delete conversation.');
      }
    }
    setConfirmState({ isOpen: false, type: null, targetConv: null });
  };

  const handleDownload = (format) => {
    if (!activeConversationId) return;
    setDownloadMenuOpen(false);
    const url = api.getExportUrl(activeConversationId, format);
    const link = document.createElement('a');
    link.href = url;
    link.download = '';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const lastAssistantIndex = (() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'assistant') return i;
    }
    return -1;
  })();

  return (
    <div className="flex h-screen overflow-hidden bg-[#e8ecf2] dark:bg-[#090d16] text-slate-800 dark:text-slate-100 transition-colors duration-200">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={loadConversationDetails}
        onNewChat={handleNewChat}
        onRequestDeleteConversation={(conv) =>
          setConfirmState({ isOpen: true, type: 'delete', targetConv: conv })
        }
        mode={mode}
        onToggleMode={() =>
          setMode((prev) => (prev === 'education' ? 'general' : 'education'))
        }
        learningLevel={learningLevel}
        onChangeLearningLevel={setLearningLevel}
        language={language}
        onChangeLanguage={setLanguage}
        onOpenLearningTools={() => setLearningToolsOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        userName={userName}
        backendConnected={Boolean(healthStatus?.backend_connected)}
        openaiConnected={Boolean(openaiTestResult?.ok)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        {/* Subtle ambient gradients */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-indigo-500/10 via-violet-500/5 to-transparent" />
        <div className="pointer-events-none absolute -top-24 right-1/4 w-96 h-96 rounded-full bg-cyan-500/8 blur-3xl" />

        {/* Top Header */}
        <header className="relative z-20 flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-slate-300/70 dark:border-slate-800/80 bg-[#eef1f6]/85 dark:bg-slate-950/75 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-semibold truncate text-slate-900 dark:text-white">
                  {activeTitle}
                </h1>
                {mode === 'education' && (
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/25 shrink-0">
                    <GraduationCap className="w-3 h-3" />
                    Education Mode
                  </span>
                )}
                {language !== 'auto' && (
                  <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border border-cyan-500/25 shrink-0">
                    {language}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Live Backend & AI Connection Pill */}
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className={`hidden md:inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-[11px] font-medium border transition-colors cursor-pointer ${
                healthStatus?.backend_connected && openaiTestResult?.ok
                  ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/15'
                  : healthStatus?.backend_connected
                  ? 'bg-amber-500/10 border-amber-500/25 text-amber-600 dark:text-amber-300 hover:bg-amber-500/15'
                  : 'bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-300 hover:bg-rose-500/15'
              }`}
              title="Click to open Settings & API Status"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  healthStatus?.backend_connected && openaiTestResult?.ok
                    ? 'bg-emerald-500 animate-pulse'
                    : healthStatus?.backend_connected
                    ? 'bg-amber-500'
                    : 'bg-rose-500'
                }`}
              />
              <span>
                {healthStatus?.backend_connected && openaiTestResult?.ok
                  ? `Backend & AI Connected`
                  : healthStatus?.backend_connected
                  ? 'Backend Connected · Check AI'
                  : 'Backend Offline'}
              </span>
            </button>
            {activeConversationId && messages.length > 0 && (
              <>
                {/* Download Transcript Dropdown */}
                <div className="relative" ref={downloadMenuRef}>
                  <button
                    type="button"
                    onClick={() => setDownloadMenuOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 transition-colors cursor-pointer"
                    title="Download conversation"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Download</span>
                  </button>

                  {downloadMenuOpen && (
                    <div className="absolute right-0 mt-1.5 w-44 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl py-1 z-30">
                      <button
                        type="button"
                        onClick={() => handleDownload('md')}
                        className="w-full text-left px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Markdown (.md)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownload('txt')}
                        className="w-full text-left px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Plain Text (.txt)
                      </button>
                    </div>
                  )}
                </div>

                {/* Clear Conversation */}
                <button
                  type="button"
                  onClick={() =>
                    setConfirmState({ isOpen: true, type: 'clear', targetConv: null })
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 border border-slate-200 dark:border-slate-800 transition-colors cursor-pointer"
                  title="Clear current conversation"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Clear</span>
                </button>
              </>
            )}

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 transition-colors cursor-pointer"
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-500" />}
            </button>
          </div>
        </header>

        {/* Missing API Key / Backend Offline / API Error Banner */}
        {(apiError ||
          (healthStatus &&
            (!healthStatus.backend_connected || !healthStatus.api_key_configured))) && (
          <div className="relative z-10 px-4 sm:px-6 pt-3">
            <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-300 text-xs sm:text-sm">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {apiError ||
                    (!healthStatus.backend_connected
                      ? healthStatus.error
                      : 'OpenAI API key is not configured. Please add OPENAI_API_KEY to your backend .env file.')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 font-medium text-xs shrink-0 self-start sm:self-center cursor-pointer"
              >
                Check Settings
              </button>
            </div>
          </div>
        )}

        {/* Messages / Welcome Area */}
        <main className="relative z-10 flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto px-3 sm:px-6 py-4 space-y-4">
            {messages.length === 0 ? (
              <WelcomeScreen
                mode={mode}
                modelName={healthStatus?.model}
                isAiConnected={Boolean(openaiTestResult?.ok)}
                onSelectSuggestion={(question) => handleSendMessage(question)}
              />
            ) : (
              messages.map((msg, idx) => (
                <ChatMessage
                  key={msg.id}
                  message={msg}
                  isLastAssistant={idx === lastAssistantIndex}
                  onRegenerate={handleRegenerate}
                  isGenerating={isGenerating}
                  isDark={isDark}
                />
              ))
            )}

            {isGenerating && (
              <div className="flex gap-3.5 sm:gap-4 py-5 px-4 sm:px-6 rounded-2xl bg-white/60 dark:bg-slate-900/55 border border-slate-200/80 dark:border-slate-800/80">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 shrink-0">
                  <Sparkles className="w-4 h-4 animate-pulse" />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    IntelliChat AI is thinking
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 typing-dot" />
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 typing-dot" />
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 typing-dot" />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </main>

        {/* Bottom Input Area */}
        <div className="relative z-10 bg-gradient-to-t from-[#e8ecf2] via-[#e8ecf2]/95 to-transparent dark:from-[#090d16] dark:via-[#090d16]/95 dark:to-transparent pt-2">
          <ChatInput
            value={input}
            onChange={setInput}
            onSend={() => handleSendMessage()}
            onStop={handleStopGeneration}
            isGenerating={isGenerating}
            isListening={isListening}
            isSpeechSupported={isSpeechSupported}
            speechError={speechError}
            onToggleVoice={startListening}
            onClearSpeechError={clearSpeechError}
          />
        </div>
      </div>

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmState.isOpen}
        title={
          confirmState.type === 'clear'
            ? 'Clear This Conversation?'
            : 'Delete Conversation?'
        }
        message={
          confirmState.type === 'clear'
            ? 'This will remove all messages from the current conversation only. Your other saved conversations will remain untouched.'
            : `Are you sure you want to permanently delete "${
                confirmState.targetConv?.title || 'this conversation'
              }"?`
        }
        confirmLabel={confirmState.type === 'clear' ? 'Clear Conversation' : 'Delete'}
        onConfirm={handleConfirmAction}
        onCancel={() =>
          setConfirmState({ isOpen: false, type: null, targetConv: null })
        }
      />

      {/* Settings Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        temperature={temperature}
        onChangeTemperature={setTemperature}
        userName={userName}
        onChangeUserName={setUserName}
        healthStatus={healthStatus}
        onRefreshHealth={refreshHealth}
        initialTestResult={openaiTestResult}
        onTestResultChange={setOpenaiTestResult}
      />

      {/* AI Learning Tools Modal */}
      <LearningToolsModal
        isOpen={learningToolsOpen}
        onClose={() => setLearningToolsOpen(false)}
        defaultLanguage={language}
        defaultLevel={learningLevel}
      />
    </div>
  );
}
