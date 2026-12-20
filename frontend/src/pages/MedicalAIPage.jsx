import React, { useEffect, useRef, useState } from 'react';
import { Bot, Send, ShieldAlert, Trash2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import { usePreferences } from '../context/PreferencesContext';
import { LANGUAGES } from '../data/i18n';
import DisclaimerBanner from '../components/DisclaimerBanner';

const QUICK_PROMPTS = [
  'When should I see a doctor for a fever?',
  'How can I manage everyday headaches safely?',
  'What are general safety tips for medicines?',
  'How is PCOS different from PCOD?',
  'How do I prevent dehydration during stomach upset?',
];

export default function MedicalAIPage() {
  const { language, setLanguage } = usePreferences();
  const [messages, setMessages] = useState([]);
  const [engine, setEngine] = useState('python-tfidf-nlp');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);

  const loadHistory = async () => {
    try {
      const data = await apiRequest('/api/ai/messages');
      setMessages(data.messages || []);
      if (data.engine) setEngine(data.engine);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (textToSend) => {
    const text = (textToSend ?? input).trim();
    if (!text || sending) return;
    setError('');
    setInput('');
    setSending(true);
    try {
      const data = await apiRequest('/api/ai/chat', {
        method: 'POST',
        body: { message: text, language },
      });
      setMessages((prev) => [...prev, data.user_message, data.assistant_message]);
      if (data.meta?.engine) setEngine(data.meta.engine);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    try {
      await apiRequest('/api/ai/messages', { method: 'DELETE' });
      setMessages([]);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Medical AI Assistant</h1>
          <p>General health education chatbot with multilingual responses and emergency guidance.</p>
        </div>
        <div className="utility-row">
          <span className="badge badge-teal">
            Engine: {engine === 'gemini-llm' ? 'Gemini LLM' : 'Python TF-IDF NLP'}
          </span>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            aria-label="Assistant language"
            style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid var(--color-border-strong)', background: '#fff' }}
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>
          {messages.length > 0 && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleClear}>
              <Trash2 size={14} /> Clear Chat
            </button>
          )}
        </div>
      </div>

      <DisclaimerBanner tone="warning" title="Important Medical Disclaimer">
        This assistant provides general health education only. It does <strong>not</strong> diagnose diseases, interpret emergencies, or prescribe treatments. For severe symptoms such as chest pain, trouble breathing, or sudden weakness, call <strong>108</strong> or <strong>112</strong> immediately.
      </DisclaimerBanner>

      {error && <div className="banner banner-danger">{error}</div>}

      <div className="grid grid-3 mb-4" style={{ gridTemplateColumns: 'minmax(0, 1fr) 290px' }}>
        <div className="chat-box">
          <div className="chat-messages">
            {messages.length === 0 ? (
              <div style={{ margin: 'auto', textAlign: 'center', maxWidth: 460, padding: 20 }}>
                <div className="empty-state-icon">
                  <Bot size={24} />
                </div>
                <h3>Ask a general health question</h3>
                <p className="text-muted mt-2">
                  Learn about everyday symptoms, preventive care, women&apos;s health, medicine safety, or when to visit a doctor — in English, Hindi, Bengali, or Tamil.
                </p>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`chat-bubble ${m.role}${m.is_emergency ? ' emergency' : ''}`}
                >
                  {m.is_emergency && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 6 }}>
                      <ShieldAlert size={16} /> Emergency Warning
                    </div>
                  )}
                  {m.content}
                </div>
              ))
            )}
            {sending && (
              <div className="chat-bubble assistant text-muted">Thinking…</div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            className="chat-input-bar"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about symptoms, preventive care, or when to see a doctor..."
              disabled={sending}
            />
            <button type="submit" className="btn btn-primary" disabled={sending || !input.trim()}>
              <Send size={16} /> Send
            </button>
          </form>
        </div>

        <div className="card" style={{ alignSelf: 'start' }}>
          <h3>Suggested Questions</h3>
          <div className="list-stack mt-3">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ textAlign: 'left', whiteSpace: 'normal', justifyContent: 'flex-start', padding: '10px 12px' }}
                onClick={() => sendMessage(q)}
              >
                {q}
              </button>
            ))}
          </div>
          <div className="divider" />
          <div style={{ fontSize: '0.84rem' }}>
            <strong>Emergency Helplines</strong>
            <div className="text-muted mt-2">Ambulance: <a href="tel:108"><strong>108</strong></a></div>
            <div className="text-muted">National Emergency: <a href="tel:112"><strong>112</strong></a></div>
            <div className="text-muted">Health Info: <a href="tel:104"><strong>104</strong></a></div>
            <div className="text-muted">Mental Health: <a href="tel:14416"><strong>14416</strong></a></div>
          </div>
        </div>
      </div>
    </div>
  );
}
