import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  BookOpen,
  CheckCircle2,
  Code2,
  FileText,
  HelpCircle,
  Languages,
  Loader2,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { api } from '../services/api';

const TOOLS = [
  {
    id: 'explain_code',
    label: 'Explain Code',
    icon: Code2,
    placeholder: 'Paste any Python, Java, C++, or JavaScript code here...',
    buttonLabel: 'Explain Code',
  },
  {
    id: 'quiz',
    label: 'Generate Quiz',
    icon: HelpCircle,
    placeholder: 'Enter a topic (e.g., Machine Learning, Binary Trees, DBMS Normalization)...',
    buttonLabel: 'Generate Quiz',
  },
  {
    id: 'summarize',
    label: 'Summarize Text',
    icon: FileText,
    placeholder: 'Paste a long article, lecture notes, or paragraph to summarize...',
    buttonLabel: 'Summarize',
  },
  {
    id: 'translate',
    label: 'Translate Text',
    icon: Languages,
    placeholder: 'Enter text to translate into your selected language...',
    buttonLabel: 'Translate',
  },
  {
    id: 'study_notes',
    label: 'Study Notes',
    icon: BookOpen,
    placeholder: 'Enter a topic for structured exam notes (e.g., Neural Networks, TCP/IP)...',
    buttonLabel: 'Generate Notes',
  },
];

export function LearningToolsModal({
  isOpen,
  onClose,
  defaultLanguage = 'English',
  defaultLevel = 'beginner',
}) {
  const [activeTool, setActiveTool] = useState('explain_code');
  const [inputText, setInputText] = useState('');
  const [targetLanguage, setTargetLanguage] = useState(
    defaultLanguage === 'auto' ? 'English' : defaultLanguage
  );
  const [learningLevel, setLearningLevel] = useState(defaultLevel);
  const [numQuestions, setNumQuestions] = useState(5);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  // Interactive Quiz State
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  if (!isOpen) return null;

  const toolMeta = TOOLS.find((t) => t.id === activeTool) || TOOLS[0];

  const handleSelectTool = (toolId) => {
    setActiveTool(toolId);
    setError('');
    setResult(null);
    setSelectedAnswers({});
    setQuizSubmitted(false);
  };

  const handleRun = async () => {
    if (!inputText.trim() || loading) return;
    setLoading(true);
    setError('');
    setResult(null);
    setSelectedAnswers({});
    setQuizSubmitted(false);

    try {
      const res = await api.runLearningTool({
        tool: activeTool,
        inputText,
        targetLanguage,
        learningLevel,
        numQuestions,
      });
      setResult(res);
    } catch (err) {
      setError(err.message || 'Failed to run learning tool.');
    } finally {
      setLoading(false);
    }
  };

  const quizQuestions = Array.isArray(result?.quiz) ? result.quiz : null;
  const quizScore = quizQuestions
    ? quizQuestions.reduce(
        (acc, q, idx) => (selectedAnswers[idx] === q.correct_index ? acc + 1 : acc),
        0
      )
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm">
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-300/80 dark:border-slate-800 bg-[#eef1f6] dark:bg-slate-900 shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-300/70 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/15 text-indigo-500">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                AI Learning Tools
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Powered by live OpenAI SDK inference
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close AI Learning Tools"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tool Tabs */}
        <div className="flex flex-wrap gap-1.5 px-5 py-3 border-b border-slate-300/70 dark:border-slate-800 bg-[#e5eaf1] dark:bg-slate-950/60">
          {TOOLS.map((tool) => {
            const Icon = tool.icon;
            const active = tool.id === activeTool;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => handleSelectTool(tool.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-[#eef1f6] dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-300/70 dark:border-slate-800 hover:border-indigo-500/40'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tool.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Options Row */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Language:</span>
              <select
                value={targetLanguage}
                onChange={(e) => setTargetLanguage(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300/80 dark:border-slate-700 bg-[#f1f4f9] dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none"
              >
                {['English', 'Kannada', 'Hindi', 'Tamil', 'Telugu'].map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            {(activeTool === 'explain_code' ||
              activeTool === 'quiz' ||
              activeTool === 'study_notes') && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Level:</span>
                <select
                  value={learningLevel}
                  onChange={(e) => setLearningLevel(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300/80 dark:border-slate-700 bg-[#f1f4f9] dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
            )}

            {activeTool === 'quiz' && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Questions:</span>
                <select
                  value={numQuestions}
                  onChange={(e) => setNumQuestions(Number(e.target.value))}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300/80 dark:border-slate-700 bg-[#f1f4f9] dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none"
                >
                  {[3, 5, 8, 10].map((n) => (
                    <option key={n} value={n}>
                      {n} MCQs
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Input Textarea */}
          <textarea
            rows={activeTool === 'explain_code' || activeTool === 'summarize' ? 6 : 3}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={toolMeta.placeholder}
            className="w-full p-3.5 rounded-xl border border-slate-300/80 dark:border-slate-700 bg-[#f1f4f9] dark:bg-slate-950/70 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 font-sans"
          />

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleRun}
              disabled={!inputText.trim() || loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50 text-white text-xs font-semibold shadow-md shadow-indigo-600/20 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{toolMeta.buttonLabel}</span>
                </>
              )}
            </button>

            {result?.model && (
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {result.model}
                {result.total_tokens ? ` · ${result.total_tokens} tokens` : ''}
                {result.latency_ms ? ` · ${(result.latency_ms / 1000).toFixed(2)}s` : ''}
              </span>
            )}
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-500">
              {error}
            </div>
          )}

          {/* Interactive Quiz Output */}
          {quizQuestions && (
            <div className="space-y-4 pt-2">
              {quizQuestions.map((q, qIdx) => {
                const chosen = selectedAnswers[qIdx];
                return (
                  <div
                    key={qIdx}
                    className="p-4 rounded-xl border border-slate-300/70 dark:border-slate-800 bg-[#e5eaf1] dark:bg-slate-950/60 space-y-2.5"
                  >
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {qIdx + 1}. {q.question}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(q.options || []).map((opt, optIdx) => {
                        const isSelected = chosen === optIdx;
                        const isCorrect = q.correct_index === optIdx;
                        let style =
                          'border-slate-300/70 dark:border-slate-800 bg-[#eef1f6] dark:bg-slate-900 text-slate-800 dark:text-slate-200';
                        if (quizSubmitted) {
                          if (isCorrect) {
                            style = 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
                          } else if (isSelected && !isCorrect) {
                            style = 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300';
                          }
                        } else if (isSelected) {
                          style = 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300';
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={quizSubmitted}
                            onClick={() =>
                              setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                            }
                            className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {quizSubmitted && (
                      <div className="flex items-start gap-2 pt-1 text-xs text-slate-600 dark:text-slate-300">
                        {chosen === q.correct_index ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        )}
                        <span>
                          <strong>Explanation:</strong> {q.explanation}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="flex items-center justify-between p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/25">
                {!quizSubmitted ? (
                  <button
                    type="button"
                    onClick={() => setQuizSubmitted(true)}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Submit Quiz & Calculate Score
                  </button>
                ) : (
                  <div className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">
                    Your Score: {quizScore} / {quizQuestions.length} (
                    {Math.round((quizScore / quizQuestions.length) * 100)}%)
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Markdown Output for Non-Quiz Tools (or fallback if quiz JSON failed) */}
          {result && !quizQuestions && (
            <div className="p-4 rounded-xl border border-slate-300/70 dark:border-slate-800 bg-[#e5eaf1] dark:bg-slate-950/60 prose-chat text-sm text-slate-800 dark:text-slate-200">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{result.output}</ReactMarkdown>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
