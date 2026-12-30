import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowUpRight, FiCpu, FiSend, FiX, FiZap } from 'react-icons/fi';
import api from '../../services/api';

const QUICK_PROMPTS = [
  'Rides from LB Nagar to Suryapet?',
  'Show me women-only rides',
  'How is fare calculated?',
  'What is my booking status?',
  'How does SOS safety work?',
];

function renderFormattedText(text = '') {
  const lines = String(text).split('\n');
  return lines.map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={i} style={{ height: 6 }} />;

    // Parse **bold** segments safely without dangerouslySetInnerHTML
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    const nodes = parts.map((p, idx) =>
      p.startsWith('**') && p.endsWith('**') ? (
        <strong key={idx} style={{ fontWeight: 600, color: '#19171c' }}>
          {p.slice(2, -2)}
        </strong>
      ) : (
        <React.Fragment key={idx}>{p}</React.Fragment>
      )
    );

    if (trimmed.startsWith('### ') || trimmed.startsWith('## ')) {
      return (
        <div key={i} className="fw-bold mt-2 mb-1" style={{ color: '#19171c', fontSize: 13.5 }}>
          {trimmed.replace(/^#{2,3}\s+/, '').replace(/\*\*/g, '')}
        </div>
      );
    }

    if (trimmed === '---') {
      return <hr key={i} className="my-2" style={{ borderColor: '#e5e4e7' }} />;
    }

    if (trimmed.startsWith('•') || trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      return (
        <div key={i} className="d-flex gap-2 mb-1" style={{ lineHeight: 1.45 }}>
          <span style={{ color: '#7a40ed', fontWeight: 700 }}>•</span>
          <span>{nodes.map((n) => (typeof n === 'string' ? n.replace(/^[•\-*]\s*/, '') : n))}</span>
        </div>
      );
    }

    return (
      <div key={i} style={{ lineHeight: 1.5, marginBottom: 2 }}>
        {nodes}
      </div>
    );
  });
}

export default function RideConnectAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([]);
  const endRef = useRef(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, sending, open]);

  const sendMessage = async (textOverride) => {
    const text = String(textOverride ?? input).trim();
    if (!text || sending) return;

    const nextHistory = [...messages, { role: 'user', content: text }];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const { data } = await api.post('/assistant/chat', {
        message: text,
        history: nextHistory.slice(-6).map((m) => ({ role: m.role, content: m.content })),
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.answer,
          sources: data.sources || [],
          retrievedCount: data.retrievedCount || 0,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Sorry, I couldn't reach the assistant API right now (${err.message}).`,
          sources: [],
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {/* Floating Capsule Launcher */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Rideconnect AI Assistant"
          className="position-fixed d-inline-flex align-items-center gap-2 border-0"
          style={{
            bottom: 24,
            right: 24,
            zIndex: 1060,
            background: '#19171c',
            color: '#ffffff',
            borderRadius: 50,
            padding: '13px 20px',
            fontWeight: 600,
            fontSize: 14,
            boxShadow:
              'rgba(25,23,28,0.16) 0px 18px 40px -6px, rgba(122,64,237,0.28) 0px 8px 20px -4px',
            cursor: 'pointer',
          }}
        >
          <span
            className="d-inline-flex align-items-center justify-content-center rounded-circle"
            style={{ width: 24, height: 24, background: '#7a40ed', color: '#ffffff' }}
          >
            <FiZap size={13} />
          </span>
          Ask Copilot
        </button>
      )}

      {/* Floating Kinetic Chat Window */}
      {open && (
        <div
          className="position-fixed d-flex flex-column overflow-hidden"
          style={{
            bottom: 20,
            right: 20,
            width: 'min(410px, calc(100vw - 32px))',
            height: 'min(590px, calc(100vh - 96px))',
            zIndex: 1070,
            background: '#ffffff',
            borderRadius: 32,
            border: '1px solid #e5e4e7',
            boxShadow:
              'rgba(25,23,28,0.03) 0px 119px 48px, rgba(25,23,28,0.08) 0px 42px 38px, rgba(25,23,28,0.12) 0px 12px 24px',
          }}
        >
          {/* Header */}
          <div
            className="d-flex align-items-center justify-content-between px-4 py-3"
            style={{ background: '#19171c', color: '#ffffff' }}
          >
            <div className="d-flex align-items-center gap-2">
              <span
                className="d-inline-flex align-items-center justify-content-center rounded-circle"
                style={{ width: 34, height: 34, background: '#7a40ed', color: '#ffffff' }}
              >
                <FiCpu size={16} />
              </span>
              <div className="fw-semibold" style={{ fontSize: 15, lineHeight: 1.2 }}>
                Rideconnect Copilot
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="btn btn-sm border-0 rounded-circle d-flex align-items-center justify-content-center"
              style={{ width: 32, height: 32, background: 'rgba(255,255,255,0.12)', color: '#ffffff' }}
              aria-label="Close assistant"
            >
              <FiX size={16} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-grow-1 p-3 overflow-auto" style={{ background: '#f2f1f3' }}>
            {messages.map((m, idx) => {
              const isUser = m.role === 'user';
              return (
                <div key={idx} className={`mb-3 d-flex flex-column ${isUser ? 'align-items-end' : 'align-items-start'}`}>
                  <div
                    style={{
                      maxWidth: '88%',
                      padding: '11px 15px',
                      borderRadius: isUser ? '22px 22px 6px 22px' : '22px 22px 22px 6px',
                      background: isUser ? '#19171c' : '#ffffff',
                      color: isUser ? '#ffffff' : '#19171c',
                      fontSize: 13.5,
                      border: isUser ? 'none' : '1px solid #e5e4e7',
                    }}
                  >
                    {isUser ? m.content : renderFormattedText(m.content)}
                  </div>

                  {/* RAG Citation Source Pills */}
                  {!isUser && m.sources?.length > 0 && (
                    <div className="mt-2 d-flex flex-wrap gap-1" style={{ maxWidth: '92%' }}>
                      {m.sources.map((src) => (
                        <Link
                          key={src.id}
                          to={src.link || '/'}
                          onClick={() => setOpen(false)}
                          className="text-decoration-none d-inline-flex align-items-center gap-1 px-2 py-1 rounded-pill"
                          style={{
                            fontSize: 10.5,
                            fontWeight: 600,
                            background: src.sourceType === 'live_ride' ? '#f5ff63' : src.sourceType === 'user_context' ? '#e6f4ff' : '#cab3f8',
                            color: '#17082c',
                          }}
                        >
                          {src.title.length > 26 ? `${src.title.slice(0, 25)}…` : src.title}
                          <FiArrowUpRight size={10} />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {sending && (
              <div
                className="d-inline-flex align-items-center gap-1 px-3 py-3 bg-white"
                style={{ borderRadius: '22px 22px 22px 6px', border: '1px solid #e5e4e7' }}
                aria-label="Generating answer"
              >
                <span className="copilot-typing-dot" />
                <span className="copilot-typing-dot" style={{ animationDelay: '0.16s' }} />
                <span className="copilot-typing-dot" style={{ animationDelay: '0.32s' }} />
              </div>
            )}

            {/* Quick Prompt Chips */}
            {messages.length === 0 && (
              <div className="mt-3 d-flex flex-wrap gap-2">
                {QUICK_PROMPTS.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    onClick={() => sendMessage(qp)}
                    className="btn btn-sm bg-white rounded-pill px-3 py-1"
                    style={{ fontSize: 12, fontWeight: 500, color: '#19171c', border: '1px solid #e5e4e7' }}
                  >
                    {qp}
                  </button>
                ))}
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 bg-white d-flex gap-2 align-items-center"
            style={{ borderTop: '1px solid #e5e4e7' }}
          >
            <input
              type="text"
              className="form-control rc-input py-2"
              style={{ fontSize: 13.5 }}
              placeholder="Ask about rides, fares, safety…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="btn d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
              style={{ width: 40, height: 40, background: '#7a40ed', color: '#ffffff', border: 'none' }}
              aria-label="Send message"
            >
              <FiSend size={15} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
