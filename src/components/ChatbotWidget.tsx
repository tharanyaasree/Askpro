import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, X, Send, Bot, CornerUpLeft, ArrowUpRight, HelpCircle } from 'lucide-react';
import { ChatMessage } from '../types';

interface ChatbotWidgetProps {
  token: string;
  onEscalateToPost: (suggestedDoubt: { title: string; body: string }) => void;
}

// A simple local parser to format basic markdown (bold, code blocks, bullet points, line breaks)
function MiniMarkdown({ text }: { text: string }) {
  if (!text) return null;
  
  // Split on double line breaks for paragraphs
  const paragraphs = text.split('\n\n');
  
  return (
    <div className="space-y-2 text-sm leading-relaxed">
      {paragraphs.map((p, pIdx) => {
        // Detect code block
        if (p.startsWith('```')) {
          const lines = p.split('\n');
          const codeLines = lines.slice(1, lines[lines.length - 1] === '```' ? lines.length - 1 : lines.length).join('\n');
          const lang = lines[0].replace('```', '') || 'code';
          return (
            <pre key={pIdx} className="bg-slate-900 text-slate-100 p-4 rounded-xl text-xs font-mono overflow-x-auto border border-slate-800 my-2">
              <div className="text-[9px] text-slate-500 uppercase tracking-wider font-bold mb-1 select-none">{lang}</div>
              <code>{codeLines}</code>
            </pre>
          );
        }

        // Parse line-by-line for bullet points
        const lines = p.split('\n');
        const formattedLines = lines.map((line, lIdx) => {
          let trimmed = line.trim();
          
          // Bullet points
          if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
            return (
              <li key={lIdx} className="list-disc list-inside ml-2">
                {parseInlineMarkdown(trimmed.substring(2))}
              </li>
            );
          }
          
          return (
            <span key={lIdx} className="block">
              {parseInlineMarkdown(line)}
            </span>
          );
        });

        return <div key={pIdx}>{formattedLines}</div>;
      })}
    </div>
  );
}

// Simple parser for inline code and bolding
function parseInlineMarkdown(text: string) {
  // Regex match for `code` and **bold**
  const parts = [];
  let currentText = text;
  
  // Simple scan
  while (currentText.length > 0) {
    const boldMatch = currentText.match(/\*\*([^*]+)\*\*/);
    const codeMatch = currentText.match(/`([^`]+)`/);
    
    if (boldMatch && (!codeMatch || boldMatch.index! < codeMatch.index!)) {
      const idx = boldMatch.index!;
      if (idx > 0) parts.push(currentText.substring(0, idx));
      parts.push(<strong key={idx} className="font-bold text-white">{boldMatch[1]}</strong>);
      currentText = currentText.substring(idx + boldMatch[0].length);
    } else if (codeMatch) {
      const idx = codeMatch.index!;
      if (idx > 0) parts.push(currentText.substring(0, idx));
      parts.push(<code key={idx} className="px-1.5 py-0.5 bg-slate-800 text-indigo-300 font-mono text-xs rounded border border-slate-700">{codeMatch[1]}</code>);
      currentText = currentText.substring(idx + codeMatch[0].length);
    } else {
      parts.push(currentText);
      break;
    }
  }
  
  return parts.length > 0 ? parts : text;
}

export default function ChatbotWidget({ token, onEscalateToPost }: ChatbotWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Load chat history on mount
  useEffect(() => {
    if (isOpen) {
      const fetchHistory = async () => {
        try {
          const res = await fetch('/api/chat/history', {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const data = await res.json();
          if (res.ok) {
            setMessages(data.history || []);
          }
        } catch (err) {
          console.error("Failed to load chat history", err);
        }
      };
      fetchHistory();
    }
  }, [isOpen, token]);

  // Scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userQuery = input.trim();
    setInput('');
    setLoading(true);
    setError(null);

    // Optimistic user message append
    const tempUserMsg: ChatMessage = {
      id: 'temp-u',
      userId: 'me',
      role: 'user',
      content: userQuery,
      createdAt: new Date().toISOString()
    };
    setMessages(prev => [...prev, tempUserMsg]);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ message: userQuery })
      });
      const data = await res.json();

      if (res.ok) {
        // Replace temp and append real messages
        setMessages(prev => {
          const filtered = prev.filter(m => m.id !== 'temp-u');
          return [...filtered, data.userMessage, data.aiMessage];
        });
      } else {
        setError(data.error || "Failed to get AI response.");
        // Remove temp on failure
        setMessages(prev => prev.filter(m => m.id !== 'temp-u'));
      }
    } catch (err) {
      console.error(err);
      setError("Network connection issue. Failed to send.");
      setMessages(prev => prev.filter(m => m.id !== 'temp-u'));
    } finally {
      setLoading(false);
    }
  };

  // Convert conversation to Suggested Doubt post
  const handleEscalate = () => {
    if (messages.length === 0) return;
    
    // Find last user query and AI response
    const lastUserQuery = [...messages].reverse().find(m => m.role === 'user');
    const lastAiReply = [...messages].reverse().find(m => m.role === 'assistant');

    let titleSuggestion = lastUserQuery ? lastUserQuery.content.slice(0, 60) : "Escalated Doubt";
    if (titleSuggestion.length >= 60) titleSuggestion += "...";

    const bodySuggestion = `[Escalated from AskPro AI Chatbot]

My query to AskPro AI was:
"${lastUserQuery ? lastUserQuery.content : ''}"

AI Chatbot's instant response:
"${lastAiReply ? lastAiReply.content : 'No response generated.'}"

---
Looking for human expert verification or peer feedback on the above!`;

    onEscalateToPost({
      title: titleSuggestion,
      body: bodySuggestion
    });

    setIsOpen(false); // Close chat widget
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 font-sans">
      {/* Floating Action Button */}
      {!isOpen && (
        <button
          id="chatbot-fab"
          onClick={() => setIsOpen(true)}
          className="w-14 h-14 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-300 active:scale-95 cursor-pointer relative group"
        >
          <Bot className="w-6 h-6 animate-pulse-soft" />
          <span className="absolute -top-10 right-0 bg-slate-950 border border-slate-800 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">
            Solve Doubt Instantly ⚡
          </span>
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div 
          id="chatbot-drawer"
          className="w-96 h-[500px] bg-slate-900 border border-slate-800 shadow-2xl rounded-2xl flex flex-col overflow-hidden animate-fade-in"
        >
          {/* Header */}
          <div className="bg-slate-950 border-b border-slate-800 text-white p-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-bold tracking-tight">AskPro AI Chatbot</h3>
                <p className="text-[10px] text-indigo-300 font-medium">Instant doubt resolution • Gemini 2.0</p>
              </div>
            </div>
            
            <div className="flex items-center gap-1.5">
              {messages.length > 0 && (
                <button
                  id="btn-chatbot-escalate"
                  onClick={handleEscalate}
                  className="flex items-center gap-1 text-[10px] font-bold bg-indigo-500/15 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/30 px-2 py-1 rounded-md transition-colors cursor-pointer"
                  title="Post this conversation as a human doubt"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>Escalate</span>
                </button>
              )}
              
              <button
                id="btn-chatbot-close"
                onClick={() => setIsOpen(false)}
                className="p-1 hover:bg-slate-850 rounded-md transition-colors cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-400 hover:text-white" />
              </button>
            </div>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto p-4 bg-slate-950/40 space-y-4">
            {messages.length === 0 && !loading && (
              <div className="flex flex-col items-center justify-center h-full text-center p-6 text-slate-500">
                <Bot className="w-12 h-12 text-slate-700 mb-2" />
                <p className="text-sm font-semibold text-slate-300">Ask a Doubt to AskPro AI</p>
                <p className="text-xs text-slate-400 mt-1 max-w-[240px]">
                  Get immediate coding, technical, or interview prep feedback. 
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5 justify-center">
                  <button 
                    onClick={() => setInput("Explain time complexity of quicksort.")}
                    className="text-[10px] bg-slate-900 border border-slate-800 px-2 py-1 rounded-full text-slate-400 hover:border-indigo-500 hover:text-indigo-300 font-medium cursor-pointer"
                  >
                    Quicksort Big O 💡
                  </button>
                  <button 
                    onClick={() => setInput("What is polymorphism in Java?")}
                    className="text-[10px] bg-slate-900 border border-slate-800 px-2 py-1 rounded-full text-slate-400 hover:border-indigo-500 hover:text-indigo-300 font-medium cursor-pointer"
                  >
                    Java Polymorphism ☕
                  </button>
                </div>
              </div>
            )}

            {messages.map((msg, index) => {
              const isAi = msg.role === 'assistant';
              return (
                <div 
                  key={msg.id || index} 
                  id={`chat-msg-${msg.id || index}`}
                  className={`flex gap-2.5 ${isAi ? 'justify-start' : 'justify-end'}`}
                >
                  {isAi && (
                    <div className="w-7 h-7 rounded-lg bg-indigo-900/30 border border-indigo-800/80 flex items-center justify-center flex-shrink-0 text-indigo-400">
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                  )}
                  <div className={`max-w-[80%] rounded-2xl p-3.5 ${
                    isAi 
                      ? "bg-slate-900 border border-slate-800 text-slate-200 shadow-md rounded-tl-none" 
                      : "bg-indigo-600 text-white rounded-tr-none shadow-md shadow-indigo-950/20"
                  }`}>
                    {isAi ? (
                      <MiniMarkdown text={msg.content} />
                    ) : (
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                    )}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div id="chat-msg-loading" className="flex gap-2.5 justify-start">
                <div className="w-7 h-7 rounded-lg bg-indigo-900/30 border border-indigo-800/80 flex items-center justify-center flex-shrink-0 text-indigo-400 animate-pulse">
                  <Bot className="w-3.5 h-3.5" />
                </div>
                <div className="bg-slate-900 border border-slate-800 text-slate-300 shadow-sm rounded-2xl rounded-tl-none p-3.5 flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce"></span>
                  <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce delay-100"></span>
                  <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce delay-200"></span>
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 bg-red-955/40 border border-red-900 text-red-200 text-xs rounded-xl text-center">
                {error}
              </div>
            )}
            
            <div ref={chatEndRef} />
          </div>

          {/* Form Input */}
          <form onSubmit={handleSend} className="p-3 bg-slate-950 border-t border-slate-800 flex gap-2">
            <input
              id="chatbot-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask AskPro AI..."
              className="flex-1 px-3 py-2 border border-slate-800 rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-slate-900 text-slate-200 placeholder-slate-500"
            />
            <button
              id="chatbot-send"
              type="submit"
              disabled={!input.trim() || loading}
              className="w-9 h-9 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl flex items-center justify-center shadow transition-colors cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
