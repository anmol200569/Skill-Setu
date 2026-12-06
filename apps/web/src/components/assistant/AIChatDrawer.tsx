import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, X, Send, Bot, User, Loader2, ArrowRight, RotateCcw, AlertCircle } from 'lucide-react';
import { API_BASE_URL, apiClient, getAuthHeaders } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { MarkdownRenderer } from '../ui/MarkdownRenderer';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt?: string;
  isStreaming?: boolean;
}

const CONV_STORAGE_KEY = 'skill_setu_mentor_conv';

export function AIChatDrawer() {
  const { profile } = useAuth();
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string>(() => {
    const stored = localStorage.getItem(CONV_STORAGE_KEY);
    if (stored) return stored;
    const next = `conv-${Date.now()}`;
    localStorage.setItem(CONV_STORAGE_KEY, next);
    return next;
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const targetRoleLabel = profile?.targetRoleName || 'Target Career';
  const createWelcomeMessage = (): ChatMessage => ({
    id: 'welcome',
    role: 'assistant',
    content: `Hi there! I'm your **Skill Setu AI Mentor**. I have your target role (**${targetRoleLabel}**) in context. Ask a question and I'll keep my answer short and actionable.`
  });

  useEffect(() => {
    if (!isOpen || messages.length > 0) return;

    let cancelled = false;
    apiClient<ChatMessage[]>(`/assistant/history?conversationId=${encodeURIComponent(conversationId)}`)
      .then((history) => {
        if (cancelled) return;
        const filtered = (history || []).filter((m) => m.role === 'user' || m.role === 'assistant');
        setMessages(
          filtered.length > 0
            ? filtered
            : [
                {
                  id: 'welcome',
                  role: 'assistant',
                  content: `Hi there! I'm your **Skill Setu AI Mentor**. I have your target role (**${targetRoleLabel}**) in context. Ask a question and I'll keep my answer short and actionable.`
                }
              ]
        );
      })
      .catch(() => {
        if (cancelled) return;
        setMessages([
          {
            id: 'welcome',
            role: 'assistant',
            content: `Hi there! I'm your **Skill Setu AI Mentor**. I have your target role (**${targetRoleLabel}**) in context. Ask a question and I'll keep my answer short and actionable.`
          }
        ]);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, conversationId, messages.length, targetRoleLabel]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, chatError]);

  const handleNewChat = () => {
    const nextConv = `conv-${Date.now()}`;
    setConversationId(nextConv);
    localStorage.setItem(CONV_STORAGE_KEY, nextConv);
    setChatError(null);
    setLastFailedPrompt(null);
    setMessages([createWelcomeMessage()]);
  };

  const handleSend = async (messageText?: string, isRetry = false) => {
    const textToSend = (messageText || input).trim();
    if (!textToSend || isLoading) return;

    setChatError(null);
    setLastFailedPrompt(null);

    if (!messageText || !isRetry) {
      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: textToSend
      };
      setMessages((prev) => [...prev, userMsg]);
      if (!messageText) {
        setInput('');
      }
    }

    const streamingMsgId = `assistant-stream-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      {
        id: streamingMsgId,
        role: 'assistant',
        content: '',
        isStreaming: true
      }
    ]);
    setIsLoading(true);

    try {
      const headers = await getAuthHeaders();
      const response = await fetch(`${API_BASE_URL}/assistant/chat?stream=true`, {
        method: 'POST',
        headers: {
          ...headers,
          Accept: 'text/event-stream'
        },
        body: JSON.stringify({
          conversationId,
          message: textToSend,
          stream: true
        })
      });

      if (!response.ok) {
        let errorMsg = 'Could not reach AI Mentor. Please try again.';
        try {
          const errJson = await response.json();
          errorMsg = errJson.message || errJson.error || errorMsg;
        } catch {
          errorMsg = response.statusText || errorMsg;
        }
        throw new Error(errorMsg);
      }

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('text/event-stream') || !response.body) {
        const res = await response.json();
        if (res?.conversationId) {
          setConversationId(res.conversationId);
          localStorage.setItem(CONV_STORAGE_KEY, res.conversationId);
        }
        setMessages((prev) =>
          prev.map((m) =>
            m.id === streamingMsgId
              ? {
                  id: res.message?.id || streamingMsgId,
                  role: 'assistant',
                  content: res.message?.content || '',
                  createdAt: res.message?.createdAt,
                  isStreaming: false
                }
              : m
          )
        );
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';
      let streamCompleted = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const parts = buffer.split('\n\n');
        buffer = parts.pop() || '';

        for (const chunk of parts) {
          const lines = chunk.split('\n');
          for (const line of lines) {
            if (!line.startsWith('data:')) continue;
            const raw = line.slice(5).trim();
            if (!raw) continue;
            let evt: any;
            try {
              evt = JSON.parse(raw);
            } catch {
              continue;
            }

            if (evt.type === 'delta' && evt.text) {
              accumulated += evt.text;
              setMessages((prev) =>
                prev.map((m) => (m.id === streamingMsgId ? { ...m, content: accumulated } : m))
              );
            } else if (evt.type === 'reset') {
              accumulated = '';
              setMessages((prev) =>
                prev.map((m) => (m.id === streamingMsgId ? { ...m, content: '' } : m))
              );
            } else if (evt.type === 'done') {
              streamCompleted = true;
              if (evt.conversationId) {
                setConversationId(evt.conversationId);
                localStorage.setItem(CONV_STORAGE_KEY, evt.conversationId);
              }
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === streamingMsgId
                    ? {
                        id: evt.message?.id || streamingMsgId,
                        role: 'assistant',
                        content: evt.message?.content || accumulated,
                        createdAt: evt.message?.createdAt,
                        isStreaming: false
                      }
                    : m
                )
              );
            } else if (evt.type === 'error') {
              throw new Error(evt.message || 'AI Mentor failed to respond.');
            }
          }
        }
      }

      if (!streamCompleted) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === streamingMsgId ? { ...m, content: accumulated, isStreaming: false } : m
          )
        );
      }
    } catch (err: any) {
      // Remove incomplete streaming placeholder on error so truncated text is never shown
      setMessages((prev) => prev.filter((m) => m.id !== streamingMsgId));
      setChatError(err.message || 'Could not reach AI Mentor. Please try again.');
      setLastFailedPrompt(textToSend);
    } finally {
      setIsLoading(false);
    }
  };

  const quickQuestions = [
    'How do I bridge my highest priority skill gap?',
    'Explain the difference between TypeScript unknown and any',
    'Suggest a practical portfolio project for my target role'
  ];

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open AI Mentor chat"
          className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full bg-[#C2410C] px-4 py-3 text-white shadow-lg hover:bg-[#9A3412] active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C] focus-visible:ring-offset-2"
        >
          <Sparkles className="w-5 h-5" />
          <span className="text-sm font-semibold">{t('mentor.button', 'Ask AI Mentor')}</span>
        </button>
      )}

      {isOpen && (
        <div
          role="dialog"
          aria-label="Skill Setu AI Mentor"
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 w-[92vw] max-w-md h-[560px] max-h-[80vh] rounded-2xl border border-border bg-card shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-secondary/50">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-full bg-[#C2410C]/10 text-[#C2410C]">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-serif font-bold text-foreground">Skill Setu AI Mentor</h4>
                <p className="text-[11px] text-muted-foreground">
                  Context: {profile?.targetRoleName || 'Target Career'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleNewChat}
                aria-label="Start new conversation"
                title="New conversation"
                className="p-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close AI Mentor"
                className="p-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-2.5 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.role === 'assistant' && (
                  <div className="w-6 h-6 rounded-full bg-[#C2410C]/15 text-[#C2410C] flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                )}
                <div
                  className={`rounded-xl px-3.5 py-2.5 max-w-[85%] ${
                    m.role === 'user'
                      ? 'bg-[#C2410C] text-white whitespace-pre-wrap leading-relaxed'
                      : 'bg-secondary text-secondary-foreground border border-border'
                  }`}
                >
                  {m.role === 'assistant' ? (
                    m.isStreaming && !m.content ? (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C2410C]" />
                        <span>Thinking concisely...</span>
                      </div>
                    ) : (
                      <>
                        <MarkdownRenderer content={m.content} />
                        {m.isStreaming && (
                          <span
                            aria-label="Typing"
                            className="inline-block w-1.5 h-3.5 ml-1 bg-[#C2410C] animate-pulse align-middle rounded-sm"
                          />
                        )}
                      </>
                    )
                  ) : (
                    m.content
                  )}
                </div>
                {m.role === 'user' && (
                  <div className="w-6 h-6 rounded-full bg-muted text-muted-foreground flex items-center justify-center flex-shrink-0 mt-0.5">
                    <User className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            ))}

            {chatError && (
              <div className="p-3 rounded-xl border border-red-500/20 bg-red-500/5 text-red-600 dark:text-red-400 text-xs space-y-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{chatError}</span>
                </div>
                {lastFailedPrompt && (
                  <button
                    type="button"
                    onClick={() => handleSend(lastFailedPrompt, true)}
                    className="text-[11px] font-semibold underline hover:opacity-80"
                  >
                    Retry last message
                  </button>
                )}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Prompt suggestions if few messages */}
          {messages.length <= 2 && (
            <div className="px-3.5 py-2.5 border-t border-border/60 bg-secondary/30 space-y-2 text-[11px]">
              <span className="block text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
                Suggested Prompts
              </span>
              <div className="flex flex-wrap gap-1.5">
                {quickQuestions.map((q, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSend(q)}
                    className="text-left bg-card border border-border hover:border-[#C2410C]/50 hover:text-[#C2410C] dark:hover:text-orange-300 rounded-full px-2.5 py-1 flex items-center gap-1 transition-colors max-w-full"
                  >
                    <span className="truncate">{q}</span>
                    <ArrowRight className="w-3 h-3 flex-shrink-0 text-muted-foreground" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input Footer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 border-t border-border bg-card flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about your skill gaps or concepts..."
              aria-label="Ask AI Mentor"
              disabled={isLoading}
              className="flex-1 bg-secondary rounded-lg px-3 py-2 text-xs border border-border focus:outline-none focus:ring-1 focus:ring-[#C2410C]"
            />
            <button
              type="submit"
              aria-label="Send message"
              disabled={isLoading || !input.trim()}
              className="p-2 rounded-lg bg-[#C2410C] text-white hover:bg-[#9A3412] disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
