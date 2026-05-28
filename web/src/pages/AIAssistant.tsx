import { useState, useRef, useEffect } from 'react';
import { Send, Loader, Sparkles, RotateCcw } from 'lucide-react';
import { Card, Button } from '../components';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  timestamp: Date;
}

export default function AIAssistant() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: 'Привіт! 👋 Я ваш AI помічник фітнес-центру. Можу допомогти з рекомендаціями тренувань, відповідями на питання про фітнес, розписанням класів та іншою інформацією. Чим я можу допомогти?',
      sender: 'ai',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!input.trim()) return;

    const messageToSend = input.trim();

    const userMessage: Message = {
      id: Date.now().toString(),
      text: messageToSend,
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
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

      if (response.ok && data?.response) {
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: data.response,
          sender: 'ai',
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, aiMessage]);
      } else {
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: data?.error
            ? `Помилка: ${data.error}`
            : 'Вибачте, виникла помилка. Переконайтесь, що сервер API запущений та ANTHROPIC_API_KEY налаштовано.',
          sender: 'ai',
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, errorMessage]);
      }
    } catch (error) {
      console.error('Error:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: 'Помилка з\'єднання. Переконайтесь, що сервер запущено.',
        sender: 'ai',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    }

    setLoading(false);
  };

  const resetChat = () => {
    setMessages([
      {
        id: '1',
        text: 'Привіт! 👋 Я ваш AI помічник фітнес-центру. Можу допомогти з рекомендаціями тренувань, відповідями на питання про фітнес, розписанням класів та іншою інформацією. Чим я можу допомогти?',
        sender: 'ai',
        timestamp: new Date(),
      },
    ]);
    setInput('');
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-3 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-4xl font-bold text-white">AI Помічник</h1>
            <p className="text-slate-400 text-sm mt-1">Інтелектуальна підтримка для вашого фітнес-центру</p>
          </div>
        </div>
        <Button
          variant="secondary"
          size="sm"
          icon={<RotateCcw className="w-4 h-4" />}
          onClick={resetChat}
        >
          Очистити чат
        </Button>
      </div>

      {/* Chat Container */}
      <Card className="h-[600px] flex flex-col">
        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto space-y-4 mb-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-3 rounded-xl ${
                  msg.sender === 'user'
                    ? 'bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-br-none'
                    : 'bg-slate-700/50 text-slate-100 border border-slate-600/50 rounded-bl-none'
                }`}
              >
                <p className="text-sm whitespace-pre-wrap break-words">{msg.text}</p>
                <p className="text-xs mt-2 opacity-70">
                  {msg.timestamp.toLocaleTimeString('uk-UA', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-slate-700/50 border border-slate-600/50 px-4 py-3 rounded-xl rounded-bl-none flex items-center space-x-2">
                <Loader className="w-5 h-5 text-[#00ff87] animate-spin" />
                <span className="text-sm text-slate-300">Думаю...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="border-t border-slate-700/50 pt-4">
          <div className="flex space-x-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder="Напишіть своє питання..."
              className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition-colors text-sm"
              disabled={loading}
            />
            <Button
              onClick={handleSendMessage}
              disabled={loading || !input.trim()}
              size="md"
              icon={loading ? <Loader className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            >
              {loading ? 'Надсилання' : 'Надіслати'}
            </Button>
          </div>
        </div>
      </Card>

      {/* Quick Actions */}
      <Card title="Популярні питання">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            'Які класи рекомендуються для початківців?',
            'Як записатися на клас йоги?',
            'Розпорядження тренування для схуднення',
            'Як розрахувати IMI',
          ].map((question, idx) => (
            <button
              key={idx}
              onClick={() => setInput(question)}
              className="p-4 border border-slate-700/50 rounded-lg hover:bg-green-900/30 hover:border-green-700/50 transition-colors text-left text-slate-300 hover:text-[#00ff87] text-sm"
            >
              {question}
            </button>
          ))}
        </div>
      </Card>
    </div>
  );
}
