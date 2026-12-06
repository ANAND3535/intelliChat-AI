import { ArrowUpRight, BookOpen, BrainCircuit, Code2, Sparkles } from 'lucide-react';
import { Logo } from './Logo';

const SUGGESTIONS = [
  {
    title: 'Explain Artificial Intelligence.',
    subtitle: 'Understand core concepts, types, and real-world applications',
    icon: BrainCircuit,
    color: 'from-indigo-500/20 to-violet-500/10 border-indigo-500/30 text-indigo-400',
  },
  {
    title: 'Teach me Python programming.',
    subtitle: 'Learn syntax, variables, loops, and functions step by step',
    icon: Code2,
    color: 'from-cyan-500/20 to-sky-500/10 border-cyan-500/30 text-cyan-400',
  },
  {
    title: 'What is Machine Learning?',
    subtitle: 'Supervised vs unsupervised learning with simple examples',
    icon: Sparkles,
    color: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/30 text-emerald-400',
  },
  {
    title: 'Help me prepare for my engineering exams.',
    subtitle: 'Study plans, key definitions, and viva preparation tips',
    icon: BookOpen,
    color: 'from-amber-500/20 to-orange-500/10 border-amber-500/30 text-amber-400',
  },
];

export function WelcomeScreen({ onSelectSuggestion, mode, modelName, isAiConnected }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-14rem)] px-4 py-8 text-center">
      <div className="mb-6 relative">
        <div className="absolute -inset-4 rounded-3xl bg-gradient-to-r from-indigo-500/30 via-violet-500/25 to-cyan-500/30 blur-2xl opacity-80" />
        <div className="relative p-1 rounded-2xl bg-gradient-to-br from-indigo-500/40 via-violet-500/30 to-cyan-400/40">
          <Logo size={68} />
        </div>
      </div>

      <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium mb-4 bg-[#eef1f6]/90 dark:bg-slate-900/80 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25 shadow-sm backdrop-blur-sm">
        <span
          className={`w-2 h-2 rounded-full ${
            isAiConnected ? 'bg-emerald-500 animate-pulse' : 'bg-indigo-400'
          }`}
        />
        <span>
          {mode === 'education'
            ? 'Education Assistant Mode Active'
            : isAiConnected
            ? `AI Connected · ${modelName || 'OpenAI SDK'}`
            : 'Powered by OpenAI API'}
        </span>
      </div>

      <h1 className="text-3xl sm:text-4xl font-bold tracking-tight bg-gradient-to-r from-slate-900 via-indigo-900 to-slate-800 dark:from-white dark:via-indigo-100 dark:to-cyan-100 bg-clip-text text-transparent mb-3">
        Hello! Welcome to IntelliChat AI.
      </h1>

      <p className="max-w-xl text-sm sm:text-base text-slate-600 dark:text-slate-400 mb-10 leading-relaxed">
        Your intelligent learning companion. Ask questions, explore ideas, and learn something new.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-2xl">
        {SUGGESTIONS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.title}
              type="button"
              onClick={() => onSelectSuggestion(item.title)}
              className="group relative text-left p-4 rounded-2xl border border-slate-300/80 dark:border-slate-800/90 bg-[#eef1f6]/90 dark:bg-slate-900/65 backdrop-blur-sm hover:bg-[#f4f6fa] dark:hover:bg-slate-800/85 hover:border-indigo-500/50 dark:hover:border-indigo-500/45 transition-all duration-200 shadow-sm hover:shadow-xl hover:shadow-indigo-500/10 hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`p-2.5 rounded-xl bg-gradient-to-br border ${item.color} shrink-0 transition-transform duration-200 group-hover:scale-105`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-sm text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors">
                      {item.title}
                    </p>
                    <ArrowUpRight className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 group-hover:text-indigo-400 transition-all shrink-0" />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {item.subtitle}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
