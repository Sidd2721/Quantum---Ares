import { useState, useRef, useEffect } from 'react';
import { Send, Zap } from 'lucide-react';
import { useChat } from '../../hooks/useChat';

const C = {
  navy: 'var(--c-primary)',
  blue: 'var(--c-accent)',
  blueLight: 'var(--c-accent-light)',
  card: 'var(--c-bg-card)',
  border: 'var(--c-border)',
  textSub: 'var(--c-text-sub)',
};

interface ChatInterfaceProps { sessionId: string; }

export function ChatInterface({ sessionId }: ChatInterfaceProps) {
  const { messages, isTyping, sendMessage } = useChat(sessionId);
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const handleSend = () => {
    if (!input.trim() || isTyping) return;
    sendMessage(input.trim());
    setInput('');
  };

  const SUGGESTIONS = ['What are the critical issues?', 'Explain quantum risk', 'Show compliance status', 'Top 3 remediation steps'];

  return (
    <div className="qa-panel" style={{ display: 'flex', flexDirection: 'column', height: 540, fontFamily: "var(--qa-font-body)" }}>
      <style>{`
        .qa-chat-input {
          flex: 1;
          background: var(--c-bg-elevated);
          border: none;
          color: ${C.navy};
          padding: 10px 14px;
          font-size: 14px;
          font-family: var(--qa-font-body);
          border-radius: 8px 0 0 8px;
          transition: border-color 0.18s ease, background-color 0.18s ease, box-shadow 0.18s ease;
        }
        .qa-chat-input::placeholder { color: ${C.textSub}; }
        .qa-chat-input:focus-visible { border-color: var(--qa-primary); box-shadow: 0 0 0 3px var(--qa-primary-soft); }
        @keyframes typing-bounce {
          0%, 80%, 100% { transform: scale(0.7); opacity: 0.4; }
          40% { transform: scale(1); opacity: 1; }
        }
      `}</style>

      {/* Header */}
      <div style={{ padding: '16px 20px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', gap: 10, background: 'var(--c-accent-light)' }}>
        <div style={{ width: 36, height: 36, background: 'var(--c-accent-hover)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Zap size={18} color={C.blue} aria-hidden="true" />
        </div>
        <div>
          <div style={{ fontFamily: "var(--qa-font-display)", fontWeight: 700, color: C.navy, fontSize: 14 }}>ARES AI Assistant</div>
          <div style={{ color: C.textSub, fontSize: 12 }}>{sessionId ? `Context: ${sessionId.slice(0, 8)}` : 'Rule Engine · RAG Search'}</div>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--qa-success)', boxShadow: '0 0 6px color-mix(in srgb, var(--qa-success) 50%, transparent)' }} />
          <span style={{ color: 'var(--qa-success)', fontSize: 11, fontWeight: 600 }}>Online</span>
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: 16, background: C.card }}>
        {messages.map((msg, idx) => (
          <div key={idx} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start', gap: 10, alignItems: 'flex-start' }}>
            {msg.role === 'assistant' && (
              <div style={{ width: 30, height: 30, background: 'var(--c-accent-hover)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                <Zap size={14} color={C.blue} aria-hidden="true" />
              </div>
            )}
            <div style={{
              maxWidth: '78%',
              padding: '12px 16px',
              borderRadius: msg.role === 'user' ? '12px 12px 4px 12px' : '12px 12px 12px 4px',
              background: msg.role === 'user' ? C.blueLight : 'var(--c-bg-elevated)',
              border: `1px solid ${msg.role === 'user' ? 'color-mix(in srgb, var(--qa-primary) 25%, transparent)' : C.border}`,
              color: C.navy,
              fontSize: 14,
              lineHeight: 1.6,
            }}>
              {msg.role === 'assistant' && (
                <div style={{ marginBottom: 6, display: 'flex', gap: 6 }}>
                  <span style={{ background: 'var(--c-accent-light)', color: C.blue, padding: '2px 8px', borderRadius: 8, fontSize: 11, fontWeight: 700 }}>
                    {(msg as any).badge || 'Advisor'}
                  </span>
                  {(msg as any).tier === 2 && (
                    <span style={{ background: 'var(--c-success-bg)', color: 'var(--c-success)', padding: '2px 8px', borderRadius: 8, fontSize: 10, fontWeight: 600 }}>
                      RAG Verified
                    </span>
                  )}
                </div>
              )}
              {msg.content}
              {msg.role === 'assistant' && (msg as any).sources?.length > 0 && (
                <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--c-border)', fontSize: 11, color: C.textSub }}>
                  Sources: {(msg as any).sources.join(', ')}
                </div>
              )}
            </div>
          </div>
        ))}

        {isTyping && (
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <div style={{ width: 30, height: 30, background: 'var(--c-accent-hover)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Zap size={14} color={C.blue} />
            </div>
            <div style={{ padding: '14px 18px', borderRadius: '12px 12px 12px 4px', background: 'var(--c-bg-elevated)', border: `1px solid ${C.border}`, display: 'flex', gap: 5, alignItems: 'center' }}>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{ width: 7, height: 7, borderRadius: '50%', background: C.blue, animation: 'typing-bounce 1.2s ease-in-out infinite', animationDelay: `${i * 0.2}s` }} />
              ))}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Suggestions */}
      <div style={{ padding: '8px 16px', borderTop: `1px solid ${C.border}`, display: 'flex', gap: 8, overflowX: 'auto', flexWrap: 'nowrap', background: 'var(--c-accent-light)' }}>
        {SUGGESTIONS.map((s) => (
          <button
            type="button"
            key={s}
            onClick={() => setInput(s)}
            style={{
              whiteSpace: 'nowrap',
              padding: '5px 12px', borderRadius: 14,
              border: `1px solid color-mix(in srgb, var(--qa-primary) 20%, transparent)`,
              background: 'var(--c-accent-hover)',
              color: C.blue, fontSize: 12, fontWeight: 500,
              cursor: 'pointer', fontFamily: "var(--qa-font-body)",
              transition: 'background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, transform 0.15s ease', flexShrink: 0,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--c-accent-light)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--c-accent-hover)')}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Input */}
      <div style={{ padding: '16px', borderTop: `1px solid ${C.border}`, display: 'flex', gap: 0 }}>
        <input
          className="qa-chat-input"
          type="text"
          aria-label="Ask about your security results"
          autoComplete="off"
          placeholder="Ask about your security results…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
        />
        <button
          type="button"
          aria-label="Send message"
          onClick={handleSend}
          disabled={isTyping || !input.trim()}
          style={{
            padding: '10px 18px',
            background: isTyping || !input.trim() ? 'var(--qa-muted)' : C.navy,
            border: 'none', borderRadius: '0 8px 8px 0',
            cursor: isTyping || !input.trim() ? 'not-allowed' : 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'background 0.2s', color: 'var(--qa-text)',
          }}
        >
          <Send size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
