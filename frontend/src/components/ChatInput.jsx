import { useEffect, useRef } from 'react';
import { Mic, MicOff, Send, Square, Volume2 } from 'lucide-react';

export function ChatInput({
  value,
  onChange,
  onSend,
  onStop,
  isGenerating,
  isListening,
  isSpeechSupported,
  speechError,
  onToggleVoice,
  onClearSpeechError,
}) {
  const textareaRef = useRef(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [value]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isGenerating && value.trim()) {
        onSend();
      }
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-6 pb-4 pt-2">
      {speechError && (
        <div className="mb-2.5 flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-300 text-xs">
          <span>{speechError}</span>
          <button
            type="button"
            onClick={onClearSpeechError}
            className="underline font-medium shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {isListening && (
        <div className="mb-2.5 flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 text-xs font-medium">
          <Volume2 className="w-3.5 h-3.5 animate-pulse" />
          <span>Listening... Speak your question clearly, then press Send or click Mic to stop.</span>
        </div>
      )}

      <div className="relative flex items-end gap-2 p-2 sm:p-2.5 rounded-3xl border border-slate-300/80 dark:border-slate-700/80 bg-[#f1f4f9] dark:bg-slate-900 shadow-lg shadow-slate-950/5 dark:shadow-black/30 focus-within:border-indigo-500/70 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all">
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask IntelliChat anything..."
          className="flex-1 max-h-44 resize-none bg-transparent px-3 py-2 text-sm sm:text-[15px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none leading-relaxed"
        />

        <div className="flex items-center gap-1.5 pb-0.5 pr-0.5 shrink-0">
          <button
            type="button"
            onClick={onToggleVoice}
            title={
              !isSpeechSupported
                ? 'Voice recognition is not supported in this browser'
                : isListening
                ? 'Stop listening'
                : 'Speak your question'
            }
            className={`p-2.5 rounded-2xl transition-all cursor-pointer ${
              isListening
                ? 'bg-rose-500 text-white shadow-md shadow-rose-500/30 animate-pulse'
                : isSpeechSupported
                ? 'text-slate-500 dark:text-slate-400 hover:text-indigo-500 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                : 'text-slate-400 dark:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            aria-label="Voice input"
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          {isGenerating ? (
            <button
              type="button"
              onClick={onStop}
              title="Stop generating"
              className="p-2.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white shadow-md shadow-rose-600/25 transition-all cursor-pointer"
              aria-label="Stop generation"
            >
              <Square className="w-4 h-4 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSend}
              disabled={!value.trim()}
              title="Send message (Enter)"
              className="p-2.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white shadow-md shadow-indigo-600/25 transition-all cursor-pointer"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <p className="text-center text-[11px] text-slate-400 dark:text-slate-500 mt-2">
        Enter to send · Shift + Enter for new line · Powered by OpenAI API
      </p>
    </div>
  );
}
