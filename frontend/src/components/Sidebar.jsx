import { useState } from 'react';
import {
  GraduationCap,
  Globe,
  MessageSquare,
  Plus,
  Search,
  Settings,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { Logo } from './Logo';

const LANGUAGES = [
  { value: 'auto', label: 'Auto-detect' },
  { value: 'English', label: 'English' },
  { value: 'Hindi', label: 'Hindi (हिन्दी)' },
  { value: 'Kannada', label: 'Kannada (ಕನ್ನಡ)' },
  { value: 'Tamil', label: 'Tamil (தமிழ்)' },
  { value: 'Telugu', label: 'Telugu (తెలుగు)' },
  { value: 'Spanish', label: 'Spanish' },
  { value: 'French', label: 'French' },
  { value: 'German', label: 'German' },
];

export function Sidebar({
  isOpen,
  onClose,
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewChat,
  onRequestDeleteConversation,
  mode,
  onToggleMode,
  learningLevel,
  onChangeLearningLevel,
  language,
  onChangeLanguage,
  onOpenLearningTools,
  onOpenSettings,
  userName,
  backendConnected,
  openaiConnected,
}) {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredConversations = searchQuery.trim()
    ? conversations.filter((c) =>
        (c.title || 'New Chat').toLowerCase().includes(searchQuery.trim().toLowerCase())
      )
    : conversations;

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-72 flex flex-col border-r border-slate-300/70 dark:border-slate-800/90 bg-[#e3e8f0] dark:bg-slate-950 transition-transform duration-200 ease-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-slate-200 dark:border-slate-800/80">
          <div className="flex items-center gap-3">
            <Logo size={34} />
            <div>
              <h2 className="font-bold text-sm tracking-tight text-slate-900 dark:text-white">
                IntelliChat AI
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                BCS515B AI Assistant
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 lg:hidden cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* New Chat & Mode Controls */}
        <div className="p-3 space-y-2.5 border-b border-slate-200 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-sm font-medium shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat</span>
          </button>

          {/* Education Assistant Mode Toggle */}
          <button
            type="button"
            onClick={onToggleMode}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
              mode === 'education'
                ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-600 dark:text-indigo-300'
                : 'bg-[#eef1f6] dark:bg-slate-900 border-slate-300/70 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400/70 dark:hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-4 h-4 shrink-0" />
              <div>
                <div className="text-xs font-semibold">Education Assistant</div>
                <div className="text-[10px] opacity-75">
                  {mode === 'education' ? 'Active · Student Tutor' : 'Switch to Tutor Mode'}
                </div>
              </div>
            </div>
            <div
              className={`w-8 h-4.5 rounded-full p-0.5 transition-colors ${
                mode === 'education' ? 'bg-indigo-500' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <div
                className={`w-3.5 h-3.5 rounded-full bg-white transition-transform ${
                  mode === 'education' ? 'translate-x-3.5' : 'translate-x-0'
                }`}
              />
            </div>
          </button>

          {mode === 'education' && (
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#eef1f6] dark:bg-slate-900 border border-slate-300/70 dark:border-slate-800">
              {['beginner', 'intermediate', 'advanced'].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onChangeLearningLevel(lvl)}
                  className={`py-1 rounded-lg text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                    learningLevel === lvl
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          )}

          {/* AI Learning Tools Button */}
          <button
            type="button"
            onClick={() => {
              onOpenLearningTools();
              onClose();
            }}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-indigo-500/25 bg-indigo-500/10 hover:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-xs font-semibold transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              <span>AI Learning Tools</span>
            </div>
            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-indigo-500/20">5 Tools</span>
          </button>

          {/* Language Selector */}
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-300/70 dark:border-slate-800 bg-[#eef1f6] dark:bg-slate-900">
            <Globe className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={language}
              onChange={(e) => onChangeLanguage(e.target.value)}
              aria-label="Response language"
              className="w-full bg-transparent text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
            >
              {LANGUAGES.map((lang) => (
                <option
                  key={lang.value}
                  value={lang.value}
                  className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                >
                  {lang.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Chat History List */}
        <div className="flex-1 overflow-y-auto px-2.5 py-3">
          <div className="px-2 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Chat History
          </div>

          {conversations.length > 0 && (
            <div className="relative px-1 mb-2.5">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search history..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs border border-slate-300/70 dark:border-slate-800 bg-[#eef1f6] dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500/60"
              />
            </div>
          )}

          {filteredConversations.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-slate-400 dark:text-slate-500">
              {conversations.length === 0
                ? 'No saved conversations yet. Start a new chat!'
                : 'No matching conversations found.'}
            </div>
          ) : (
            <div className="space-y-1">
              {filteredConversations.map((conv) => {
                const isActive = conv.id === activeConversationId;
                return (
                  <div
                    key={conv.id}
                    className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 font-medium'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-900'
                    }`}
                    onClick={() => {
                      onSelectConversation(conv.id);
                      onClose();
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MessageSquare className="w-4 h-4 shrink-0 opacity-70" />
                      <span className="truncate text-xs">{conv.title || 'New Chat'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRequestDeleteConversation(conv);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-all cursor-pointer"
                      title="Delete conversation"
                      aria-label="Delete conversation"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Status, Settings & User Profile */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800/80 space-y-2">
          {/* Live Connection Status Card */}
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#eef1f6] dark:bg-slate-900/90 border border-slate-300/70 dark:border-slate-800 hover:border-indigo-500/40 transition-colors cursor-pointer"
            title="View connection details"
          >
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  backendConnected && openaiConnected
                    ? 'bg-emerald-500 animate-pulse'
                    : backendConnected
                    ? 'bg-amber-500'
                    : 'bg-rose-500'
                }`}
              />
              <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200">
                {backendConnected && openaiConnected
                  ? 'Backend & AI Connected'
                  : backendConnected
                  ? 'Backend OK · AI Setup'
                  : 'Backend Offline'}
              </span>
            </div>
            <span className="text-[10px] font-mono text-slate-400">
              {backendConnected ? 'ONLINE' : 'OFFLINE'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-900 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4 text-slate-400" />
            <span>Settings & API Status</span>
          </button>

          <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#eef1f6] dark:bg-slate-900 border border-slate-300/70 dark:border-slate-800">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center text-white shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {userName || 'Student User'}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                5th Sem AI · BCS515B
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
