import React, { useState } from 'react';
import { Bot, Send, Sparkles, User } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const SUGGESTED_QUESTIONS = [
  'What are my major skill gaps?',
  'Why is Python recommended?',
  'Which competency should I improve first?',
  'What courses are suitable for my designation?',
  'How can I improve my competency score?',
];

export default function AssistantPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hello! I am the SkillAI Explanation Assistant. Ask me about your skill gaps, recommended iGOT Karmayogi / NSSTA TPAC courses, competency priorities, or learning roadmap.',
      engine: 'local_analytical_engine',
      isLlm: false,
    },
  ]);
  const [input, setInput] = useState('');
  const [asking, setAsking] = useState(false);

  const sendQuestion = async (questionText) => {
    const q = (questionText || input).trim();
    if (!q) return;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setAsking(true);
    try {
      const res = await api.askAssistant(q, user.id);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.answer,
          engine: res.engine_used,
          isLlm: res.is_llm_generated,
          highlights: res.highlights || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: `Error: ${err.message}`, engine: 'error', isLlm: false },
      ]);
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="gov-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-navy-900 dark:text-white flex items-center gap-2">
              <Bot className="h-5 w-5 text-sky-600" />
              AI Skill Intelligence Explanation Assistant
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Grounded directly in your stored competencies, skill gap report, and ranked recommendations.
            </p>
          </div>
          <span className="text-[11px] px-2.5 py-1 rounded-full bg-navy-50 dark:bg-navy-800 text-navy-800 dark:text-sky-200 border border-navy-200 dark:border-navy-700 self-start">
            Transparent Engine Reporting
          </span>
        </div>

        <div className="flex flex-wrap gap-2 mt-4">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => sendQuestion(q)}
              disabled={asking}
              className="px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-sky-50 hover:text-sky-700 dark:hover:bg-slate-700 text-xs font-medium transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Messages */}
      <div className="gov-card p-5 space-y-4 min-h-[380px] max-h-[520px] overflow-y-auto">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {m.role === 'assistant' && (
              <div className="h-8 w-8 rounded-lg bg-navy-800 text-white flex items-center justify-center shrink-0">
                <Sparkles className="h-4 w-4" />
              </div>
            )}
            <div
              className={`max-w-[82%] rounded-xl p-4 text-sm whitespace-pre-line ${
                m.role === 'user'
                  ? 'bg-navy-800 text-white'
                  : 'bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
              }`}
            >
              {m.text}
              {m.role === 'assistant' && m.engine && (
                <div className="mt-2 pt-2 border-t border-slate-200/70 dark:border-slate-700 text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Source: {m.isLlm ? `LLM (${m.engine})` : 'Local Analytical Recommendation Engine (No external LLM key configured)'}
                  </span>
                </div>
              )}
            </div>
            {m.role === 'user' && (
              <div className="h-8 w-8 rounded-lg bg-sky-600 text-white flex items-center justify-center shrink-0">
                <User className="h-4 w-4" />
              </div>
            )}
          </div>
        ))}
        {asking && <div className="text-xs text-slate-500 italic">Analyzing your skill intelligence records...</div>}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuestion();
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about your skill gaps, Python recommendation, or learning pathway..."
          className="flex-1 px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm outline-none focus:ring-2 focus:ring-sky-500"
        />
        <button
          type="submit"
          disabled={asking || !input.trim()}
          className="px-5 py-3 rounded-xl bg-navy-800 hover:bg-navy-700 text-white text-sm font-medium inline-flex items-center gap-2 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          Ask
        </button>
      </form>
    </div>
  );
}
