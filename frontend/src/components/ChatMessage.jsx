import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark, oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Check, Copy, Languages, Loader2, RefreshCw, Sparkles, Square, User, Volume2, X } from 'lucide-react';
import { api } from '../services/api';

function CodeBlock({ inline, className, children, isDark, ...props }) {
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || '');
  const codeText = String(children).replace(/\n$/, '');

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  if (!inline && match) {
    return (
      <div className="my-3 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700/80 shadow-sm">
        <div className="flex items-center justify-between px-3.5 py-2 bg-slate-100 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700/80 text-xs text-slate-600 dark:text-slate-300">
          <span className="font-mono font-medium uppercase tracking-wider text-[11px]">
            {match[1]}
          </span>
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-emerald-500 font-medium">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy code</span>
              </>
            )}
          </button>
        </div>
        <SyntaxHighlighter
          style={isDark ? oneDark : oneLight}
          language={match[1]}
          PreTag="div"
          customStyle={{
            margin: 0,
            padding: '1rem',
            fontSize: '0.84rem',
            lineHeight: '1.55',
            background: isDark ? '#0f172a' : '#f8fafc',
          }}
          {...props}
        >
          {codeText}
        </SyntaxHighlighter>
      </div>
    );
  }

  return (
    <code
      className="px-1.5 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-indigo-600 dark:text-indigo-300 text-[0.85em] font-mono"
      {...props}
    >
      {children}
    </code>
  );
}

export function ChatMessage({
  message,
  isLastAssistant,
  onRegenerate,
  isGenerating,
  isDark,
}) {
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [translateLang, setTranslateLang] = useState('Kannada');
  const [translating, setTranslating] = useState(false);
  const [translatedText, setTranslatedText] = useState('');
  const [translateError, setTranslateError] = useState('');
  const isUser = message.role === 'user';
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    return () => {
      if (speaking && ttsSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [speaking, ttsSupported]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleToggleSpeak = () => {
    if (!ttsSupported) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const plainText = message.content.replace(/[#*`>_~]/g, ' ').replace(/\s+/g, ' ').trim();
    const utterance = new SpeechSynthesisUtterance(plainText);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleTranslate = async () => {
    if (translating) return;
    setTranslating(true);
    setTranslateError('');
    try {
      const res = await api.runLearningTool({
        tool: 'translate',
        inputText: message.content,
        targetLanguage: translateLang,
      });
      setTranslatedText(res.output || '');
    } catch (err) {
      setTranslateError(err.message || 'Translation failed.');
    } finally {
      setTranslating(false);
    }
  };

  return (
    <div
      className={`group flex gap-3.5 sm:gap-4 py-5 px-4 sm:px-6 rounded-2xl transition-colors ${
        isUser
          ? 'bg-transparent justify-end'
          : 'bg-[#eef1f6]/90 dark:bg-slate-900/55 border border-slate-300/70 dark:border-slate-800/80 shadow-sm'
      }`}
    >
      {!isUser && (
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 shrink-0 mt-0.5">
          <Sparkles className="w-4 h-4" />
        </div>
      )}

      <div className={`min-w-0 ${isUser ? 'max-w-[85%] sm:max-w-[75%]' : 'flex-1'}`}>
        {isUser ? (
          <div className="rounded-2xl rounded-tr-sm px-4 py-3 bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/15 text-sm sm:text-[15px] leading-relaxed whitespace-pre-wrap break-words">
            {message.content}
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs font-semibold tracking-wide text-slate-700 dark:text-slate-300">
                IntelliChat AI
              </span>
            </div>
            <div className="prose-chat text-sm sm:text-[15px] text-slate-800 dark:text-slate-200 break-words">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code: (props) => <CodeBlock {...props} isDark={isDark} />,
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2 border-t border-slate-200/60 dark:border-slate-800/70">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Copy response"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="text-emerald-500">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>

                {ttsSupported && (
                  <button
                    type="button"
                    onClick={handleToggleSpeak}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      speaking
                        ? 'text-indigo-500 bg-indigo-500/10'
                        : 'text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                    }`}
                    title={speaking ? 'Stop reading aloud' : 'Read response aloud'}
                  >
                    {speaking ? (
                      <>
                        <Square className="w-3 h-3 fill-current" />
                        <span>Stop</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Listen</span>
                      </>
                    )}
                  </button>
                )}

                {isLastAssistant && (
                  <button
                    type="button"
                    onClick={onRegenerate}
                    disabled={isGenerating}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
                    title="Regenerate response"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
                    <span>Regenerate</span>
                  </button>
                )}

                {/* Inline Translate Control */}
                <div className="inline-flex items-center gap-1 ml-1 pl-2 border-l border-slate-300/60 dark:border-slate-700/70">
                  <select
                    value={translateLang}
                    onChange={(e) => setTranslateLang(e.target.value)}
                    aria-label="Translate to language"
                    className="bg-transparent text-[11px] font-medium text-slate-500 dark:text-slate-400 focus:outline-none cursor-pointer"
                  >
                    {['Kannada', 'Hindi', 'English', 'Tamil', 'Telugu'].map((lang) => (
                      <option
                        key={lang}
                        value={lang}
                        className="bg-[#eef1f6] dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      >
                        {lang}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleTranslate}
                    disabled={translating}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
                    title="Translate this response"
                  >
                    {translating ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Languages className="w-3.5 h-3.5" />
                    )}
                    <span>Translate</span>
                  </button>
                </div>
              </div>

              {message.meta && (
                <div className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                  {message.meta.model}
                  {message.meta.total_tokens ? ` · ${message.meta.total_tokens} tokens` : ''}
                  {message.meta.latency_ms ? ` · ${(message.meta.latency_ms / 1000).toFixed(2)}s` : ''}
                </div>
              )}
            </div>

            {translateError && (
              <div className="mt-2.5 text-xs text-rose-500">{translateError}</div>
            )}

            {translatedText && (
              <div className="mt-3 p-3.5 rounded-xl border border-indigo-500/25 bg-indigo-500/5 dark:bg-indigo-950/25">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                    Translated ({translateLang})
                  </span>
                  <button
                    type="button"
                    onClick={() => setTranslatedText('')}
                    className="p-0.5 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    title="Hide translation"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="prose-chat text-sm text-slate-800 dark:text-slate-200">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {translatedText}
                  </ReactMarkdown>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {isUser && (
        <div className="w-8 h-8 rounded-xl bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-300 shrink-0 mt-0.5">
          <User className="w-4 h-4" />
        </div>
      )}
    </div>
  );
}
