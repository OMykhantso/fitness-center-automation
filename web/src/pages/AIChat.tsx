import { useState, useRef, useEffect } from 'react';
import { Send, Loader, Sparkles, RotateCcw, ArrowLeft, Zap, Brain, MessageSquare } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  timestamp: Date;
}

const QUICK_QUESTIONS = [
  { icon: '💪', text: 'Які класи підходять для початківців?' },
  { icon: '🔥', text: 'Порадь план тренувань для схуднення' },
  { icon: '🧘', text: 'Чим відрізняється йога від пілатесу?' },
  { icon: '📅', text: 'Як часто потрібно тренуватися?' },
  { icon: '🥗', text: 'Як харчуватися до та після тренування?' },
  { icon: '🏋️', text: 'Як правильно почати займатися в залі?' },
];

export default function AIChat() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: 'Привіт! Я твій персональний AI-тренер 🤖💪\n\nМожу допомогти з:\n• Персональними планами тренувань\n• Порадами по харчуванню\n• Вибором класів та тренерів\n• Відповідями на будь-які питання про фітнес\n\nЗ чого почнемо?',
      sender: 'ai',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;

    const messageToSend = text.trim();
    setInput('');

    const userMessage: Message = {
      id: Date.now().toString(),
      text: messageToSend,
      sender: 'user',
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);

    try {
      const authToken = localStorage.getItem('token') || localStorage.getItem('authToken');
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({ message: messageToSend }),
      });

      const data = await response.json();

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: response.ok && data?.response
          ? data.response
          : data?.error
            ? `Помилка: ${data.error}`
            : 'Вибачте, виникла помилка. Спробуйте ще раз.',
        sender: 'ai',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, aiMessage]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          text: 'Не вдалося підключитися до сервера. Переконайтесь, що backend запущений.',
          sender: 'ai',
          timestamp: new Date(),
        },
      ]);
    }
    setLoading(false);
    inputRef.current?.focus();
  };

  const resetChat = () => {
    setMessages([
      {
        id: '1',
        text: 'Привіт! Я твій персональний AI-тренер 🤖💪\n\nМожу допомогти з:\n• Персональними планами тренувань\n• Порадами по харчуванню\n• Вибором класів та тренерів\n• Відповідями на будь-які питання про фітнес\n\nЗ чого почнемо?',
        sender: 'ai',
        timestamp: new Date(),
      },
    ]);
    setInput('');
    inputRef.current?.focus();
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0a0a 0%, #0d1117 50%, #0a0a0a 100%)',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: "'Montserrat', sans-serif",
    }}>
      {/* Header */}
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        background: 'rgba(10, 10, 10, 0.95)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(0, 255, 135, 0.15)',
        padding: '16px 24px',
      }}>
        <div style={{
          maxWidth: '1100px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <Link
              to="/"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: '#64748b',
                textDecoration: 'none',
                fontSize: '14px',
                fontWeight: '500',
                transition: 'color 0.2s',
              }}
              onMouseEnter={e => (e.currentTarget.style.color = '#00ff87')}
              onMouseLeave={e => (e.currentTarget.style.color = '#64748b')}
            >
              <ArrowLeft size={16} />
              Назад
            </Link>
            <div style={{ width: '1px', height: '20px', background: '#2a2a2a' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                background: 'linear-gradient(135deg, #00ff87, #00cc6a)',
                borderRadius: '10px',
                padding: '8px',
                display: 'flex',
                alignItems: 'center',
              }}>
                <Brain size={18} color="#0a0a0a" />
              </div>
              <div>
                <div style={{
                  fontSize: '16px',
                  fontWeight: '700',
                  background: 'linear-gradient(135deg, #00ff87, #00cc6a)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  letterSpacing: '0.5px',
                }}>Elite Fitness AI</div>
                <div style={{ fontSize: '11px', color: '#64748b', marginTop: '1px' }}>Персональний AI-тренер</div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* Online indicator */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{
                width: '8px', height: '8px',
                borderRadius: '50%',
                background: '#00ff87',
                boxShadow: '0 0 8px #00ff87',
                animation: 'pulse 2s infinite',
              }} />
              <span style={{ fontSize: '12px', color: '#64748b' }}>Онлайн</span>
            </div>

            <button
              onClick={resetChat}
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '8px',
                color: '#94a3b8',
                padding: '8px 14px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: '500',
                transition: 'all 0.2s',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLButtonElement).style.background = 'rgba(0,255,135,0.08)';
                (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(0,255,135,0.3)';
                (e.currentTarget as HTMLButtonElement).style.color = '#00ff87';
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.04)';
                (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.1)';
                (e.currentTarget as HTMLButtonElement).style.color = '#94a3b8';
              }}
            >
              <RotateCcw size={14} />
              Новий чат
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div style={{
        flex: 1,
        display: 'flex',
        maxWidth: '1100px',
        margin: '0 auto',
        width: '100%',
        padding: '24px',
        gap: '24px',
      }}>
        {/* Sidebar */}
        <aside style={{
          width: '280px',
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}>
          {/* AI info card */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(0,255,135,0.08), rgba(0,204,106,0.04))',
            border: '1px solid rgba(0,255,135,0.2)',
            borderRadius: '16px',
            padding: '20px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
              <Sparkles size={16} color="#00ff87" />
              <span style={{ fontSize: '13px', fontWeight: '600', color: '#00ff87', letterSpacing: '0.5px' }}>
                ЩО Я ВМІЮ
              </span>
            </div>
            {[
              { icon: '🏋️', label: 'Плани тренувань' },
              { icon: '🥗', label: 'Поради по харчуванню' },
              { icon: '📊', label: 'Аналіз прогресу' },
              { icon: '📅', label: 'Підбір класів' },
              { icon: '🩺', label: 'Відновлення та відпочинок' },
              { icon: '💡', label: 'Мотивація та поради' },
            ].map((item, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', gap: '10px',
                padding: '8px 0',
                borderBottom: i < 5 ? '1px solid rgba(255,255,255,0.04)' : 'none',
              }}>
                <span style={{ fontSize: '16px' }}>{item.icon}</span>
                <span style={{ fontSize: '13px', color: '#94a3b8' }}>{item.label}</span>
              </div>
            ))}
          </div>

          {/* Stats */}
          <div style={{
            background: 'rgba(255,255,255,0.02)',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: '16px',
            padding: '20px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
              <Zap size={14} color="#64748b" />
              <span style={{ fontSize: '12px', fontWeight: '600', color: '#64748b', letterSpacing: '0.5px' }}>
                СТАТИСТИКА
              </span>
            </div>
            {[
              { label: 'Повідомлень', value: messages.length - 1 },
              { label: 'AI відповідей', value: messages.filter(m => m.sender === 'ai').length - 1 },
            ].map((s, i) => (
              <div key={i} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '8px 0',
                borderBottom: i === 0 ? '1px solid rgba(255,255,255,0.04)' : 'none',
              }}>
                <span style={{ fontSize: '12px', color: '#64748b' }}>{s.label}</span>
                <span style={{ fontSize: '18px', fontWeight: '700', color: '#00ff87' }}>{s.value}</span>
              </div>
            ))}
          </div>
        </aside>

        {/* Chat area */}
        <div style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          background: 'rgba(255,255,255,0.02)',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: '20px',
          overflow: 'hidden',
          minHeight: '600px',
        }}>
          {/* Chat header */}
          <div style={{
            padding: '16px 20px',
            borderBottom: '1px solid rgba(255,255,255,0.06)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            background: 'rgba(255,255,255,0.01)',
          }}>
            <MessageSquare size={16} color="#00ff87" />
            <span style={{ fontSize: '14px', fontWeight: '600', color: '#e2e8f0' }}>Чат</span>
            <div style={{
              marginLeft: 'auto',
              fontSize: '12px', color: '#64748b',
            }}>
              {messages.length} повідомлень
            </div>
          </div>

          {/* Messages */}
          <div style={{
            flex: 1,
            overflowY: 'auto',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}>
            {messages.map((msg) => (
              <div
                key={msg.id}
                style={{
                  display: 'flex',
                  justifyContent: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                  alignItems: 'flex-end',
                  gap: '10px',
                }}
              >
                {msg.sender === 'ai' && (
                  <div style={{
                    width: '32px', height: '32px', borderRadius: '10px',
                    background: 'linear-gradient(135deg, #00ff87, #00cc6a)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    <Brain size={16} color="#0a0a0a" />
                  </div>
                )}

                <div style={{
                  maxWidth: '70%',
                  padding: '12px 16px',
                  borderRadius: msg.sender === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                  background: msg.sender === 'user'
                    ? 'linear-gradient(135deg, #00ff87, #00cc6a)'
                    : 'rgba(255,255,255,0.06)',
                  border: msg.sender === 'user'
                    ? 'none'
                    : '1px solid rgba(255,255,255,0.08)',
                  color: msg.sender === 'user' ? '#0a0a0a' : '#e2e8f0',
                  boxShadow: msg.sender === 'user'
                    ? '0 4px 20px rgba(0,255,135,0.2)'
                    : '0 2px 8px rgba(0,0,0,0.3)',
                }}>
                  <p style={{
                    fontSize: '14px',
                    lineHeight: '1.6',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    margin: 0,
                    fontWeight: msg.sender === 'user' ? '600' : '400',
                  }}>
                    {msg.text}
                  </p>
                  <p style={{
                    fontSize: '11px',
                    marginTop: '6px',
                    opacity: 0.6,
                    textAlign: 'right',
                    marginBottom: 0,
                  }}>
                    {msg.timestamp.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>

                {msg.sender === 'user' && (
                  <div style={{
                    width: '32px', height: '32px', borderRadius: '10px',
                    background: 'rgba(255,255,255,0.08)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0,
                    fontSize: '16px',
                  }}>👤</div>
                )}
              </div>
            ))}

            {loading && (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '10px' }}>
                <div style={{
                  width: '32px', height: '32px', borderRadius: '10px',
                  background: 'linear-gradient(135deg, #00ff87, #00cc6a)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Brain size={16} color="#0a0a0a" />
                </div>
                <div style={{
                  padding: '12px 20px',
                  borderRadius: '18px 18px 18px 4px',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  display: 'flex', alignItems: 'center', gap: '10px',
                }}>
                  <Loader size={14} color="#00ff87" style={{ animation: 'spin 1s linear infinite' }} />
                  <span style={{ fontSize: '13px', color: '#64748b' }}>AI думає...</span>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    {[0, 1, 2].map(i => (
                      <div key={i} style={{
                        width: '6px', height: '6px', borderRadius: '50%',
                        background: '#00ff87',
                        opacity: 0.4,
                        animation: `bounce 1.4s ease-in-out ${i * 0.16}s infinite`,
                      }} />
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick questions */}
          <div style={{
            padding: '12px 20px',
            borderTop: '1px solid rgba(255,255,255,0.04)',
            display: 'flex', gap: '8px', flexWrap: 'wrap',
            background: 'rgba(255,255,255,0.01)',
          }}>
            {QUICK_QUESTIONS.map((q, i) => (
              <button
                key={i}
                onClick={() => sendMessage(q.text)}
                disabled={loading}
                style={{
                  display: 'flex', alignItems: 'center', gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '20px',
                  border: '1px solid rgba(255,255,255,0.08)',
                  background: 'rgba(255,255,255,0.03)',
                  color: '#94a3b8',
                  fontSize: '12px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.2s',
                  whiteSpace: 'nowrap',
                }}
                onMouseEnter={e => {
                  if (!loading) {
                    (e.currentTarget as HTMLButtonElement).style.background = 'rgba(0,255,135,0.08)';
                    (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(0,255,135,0.3)';
                    (e.currentTarget as HTMLButtonElement).style.color = '#00ff87';
                  }
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.03)';
                  (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.08)';
                  (e.currentTarget as HTMLButtonElement).style.color = '#94a3b8';
                }}
              >
                <span>{q.icon}</span>
                <span>{q.text}</span>
              </button>
            ))}
          </div>

          {/* Input */}
          <div style={{
            padding: '16px 20px',
            borderTop: '1px solid rgba(255,255,255,0.06)',
            background: 'rgba(255,255,255,0.01)',
          }}>
            <div style={{
              display: 'flex', gap: '12px', alignItems: 'center',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '14px',
              padding: '4px 4px 4px 16px',
              transition: 'border-color 0.2s',
            }}>
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage(input)}
                placeholder="Напишіть питання про тренування, харчування, класи..."
                disabled={loading}
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: '#e2e8f0',
                  fontSize: '14px',
                  padding: '10px 0',
                }}
              />
              <button
                onClick={() => sendMessage(input)}
                disabled={loading || !input.trim()}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  width: '42px', height: '42px',
                  borderRadius: '10px',
                  border: 'none',
                  background: (!loading && input.trim())
                    ? 'linear-gradient(135deg, #00ff87, #00cc6a)'
                    : 'rgba(255,255,255,0.06)',
                  color: (!loading && input.trim()) ? '#0a0a0a' : '#475569',
                  cursor: (!loading && input.trim()) ? 'pointer' : 'not-allowed',
                  transition: 'all 0.2s',
                  flexShrink: 0,
                }}
              >
                {loading
                  ? <Loader size={18} style={{ animation: 'spin 1s linear infinite' }} />
                  : <Send size={18} />
                }
              </button>
            </div>
            <p style={{
              fontSize: '11px', color: '#334155', marginTop: '8px', textAlign: 'center',
            }}>
              Enter — надіслати • Powered by Claude AI
            </p>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes bounce {
          0%, 80%, 100% { transform: translateY(0); }
          40% { transform: translateY(-6px); }
        }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.08); border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: rgba(0,255,135,0.3); }
      `}</style>
    </div>
  );
}
