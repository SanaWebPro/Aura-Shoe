import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MessageSquare, Send, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatPKR } from '../data/seedData';

// Safe inline markdown renderer that turns [Label](/product/ID) into real SPA navigation links
function renderFormattedText(
  text: string,
  onNavigate: (href: string) => void
): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    const tokens: React.ReactNode[] = [];
    const pattern = /\[([^\]]+)\]\((\/[a-zA-Z0-9\-_/?=&%]+)\)|\*\*([^*]+)\*\*/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = pattern.exec(line)) !== null) {
      if (match.index > lastIndex) {
        tokens.push(line.slice(lastIndex, match.index));
      }
      if (match[1] && match[2]) {
        const label = match[1];
        const href = match[2];
        tokens.push(
          <button
            key={`${lineIdx}-${match.index}`}
            type="button"
            onClick={() => onNavigate(href)}
            className="font-semibold text-[#C084FC] underline underline-offset-2 hover:text-[#F0ABFC] cursor-pointer text-left"
          >
            {label}
          </button>
        );
      } else if (match[3]) {
        tokens.push(
          <strong key={`${lineIdx}-${match.index}`} className="font-semibold text-[#F8F7FF]">
            {match[3]}
          </strong>
        );
      }
      lastIndex = pattern.lastIndex;
    }

    if (lastIndex < line.length) {
      tokens.push(line.slice(lastIndex));
    }

    return (
      <span key={lineIdx} className={lineIdx > 0 ? 'block mt-1.5' : 'block'}>
        {tokens.length > 0 ? tokens : line}
      </span>
    );
  });
}

export const ChatbotPopup: React.FC = () => {
  const {
    isChatOpen,
    setChatOpen,
    chatHistory,
    appendChatMessage,
    clearChatHistory,
    products,
    settings,
    currentPath,
    whatsappNumber,
    navigate,
  } = useStore();

  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Detect active product page for automatic context awareness
  const currentProduct = useMemo(() => {
    const match = currentPath.match(/^\/product\/([^/]+)$/);
    if (!match) return null;
    const id = decodeURIComponent(match[1]);
    return products.find((p) => p.id === id) || null;
  }, [currentPath, products]);

  useEffect(() => {
    if (isChatOpen && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatHistory, isSending, streamingText, isChatOpen]);

  useEffect(() => {
    if (isChatOpen && window.innerWidth >= 640) {
      window.setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [isChatOpen]);

  const suggestions = useMemo(() => {
    if (currentProduct) {
      return [
        `Tell me about ${currentProduct.name}`,
        'Check available sizes',
        'Delivery charges',
        'How to place an order?',
        'Yeh joota daily running ke liye kaisa hai?',
      ];
    }
    return [
      "Show me men's shoes",
      "Show me women's shoes",
      "Show me kids' shoes",
      'Show me sale items',
      'Find shoes under Rs. 5,000',
      'Check available sizes',
      'Track my order',
      'Delivery charges',
      'How to place an order?',
    ];
  }, [currentProduct]);

  const sendMessage = async (rawText: string) => {
    const message = rawText.trim();
    if (!message || isSending) return;

    appendChatMessage({
      id: `u_${Date.now()}`,
      role: 'user',
      text: message,
      timestamp: new Date().toISOString(),
    });
    setInput('');
    setIsSending(true);
    setStreamingText('');

    const compactCatalog = products.map((p) => ({
      id: p.id,
      name: p.name,
      brand: p.brand,
      category: p.category,
      price: p.salePrice,
      originalPrice: p.originalPrice,
      discountPercent: p.discountPercent,
      sizes: p.availableSizes,
      colors: p.availableColors,
      stock: p.stock,
      rating: p.rating,
      type: p.shoeType,
      surface: p.surface,
      material: p.material,
      features: p.features,
      description: p.description,
      tags: p.tags,
    }));

    const activeProductPayload = currentProduct
      ? {
          id: currentProduct.id,
          name: currentProduct.name,
          brand: currentProduct.brand,
          category: currentProduct.category,
          price: currentProduct.salePrice,
          originalPrice: currentProduct.originalPrice,
          discountPercent: currentProduct.discountPercent,
          sizes: currentProduct.availableSizes,
          colors: currentProduct.availableColors,
          stock: currentProduct.stock,
          rating: currentProduct.rating,
          type: currentProduct.shoeType,
          surface: currentProduct.surface,
          material: currentProduct.material,
          features: currentProduct.features,
          description: currentProduct.description,
          tags: currentProduct.tags,
        }
      : null;

    const historyPayload = chatHistory
      .filter((m) => m.id !== 'welcome' && !m.isError)
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 25000);

    try {
      const res = await fetch('/api/chat?stream=1', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        signal: controller.signal,
        body: JSON.stringify({
          message,
          history: historyPayload,
          catalog: compactCatalog,
          currentProduct: activeProductPayload,
          currentPath,
          storeInfo: {
            storeName: settings.storeName,
            deliveryCharge: settings.deliveryCharge,
            freeDeliveryThreshold: settings.freeDeliveryThreshold,
            returnWindowDays: settings.returnWindowDays,
            cityDispatchTime: settings.cityDispatchTime,
            chatbotNotes: settings.chatbotNotes,
            whatsappNumber,
            supportEmail: settings.supportEmail,
          },
        }),
      });

      const contentType = res.headers.get('content-type') || '';

      // Graceful JSON error response (e.g., 400 / 503)
      if (!res.ok || contentType.includes('application/json')) {
        const data = (await res.json()) as { reply?: string; error?: string };
        if (!res.ok || !data.reply) {
          appendChatMessage({
            id: `e_${Date.now()}`,
            role: 'assistant',
            text:
              data.error ||
              'Sorry, I could not reach the assistant right now. Please try again.',
            timestamp: new Date().toISOString(),
            isError: true,
          });
        } else {
          appendChatMessage({
            id: `a_${Date.now()}`,
            role: 'assistant',
            text: data.reply,
            timestamp: new Date().toISOString(),
          });
        }
        return;
      }

      // Smooth SSE streaming reader
      if (!res.body) {
        throw new Error('Missing stream body');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let assembled = '';
      let streamError = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split('\n\n');
        buffer = frames.pop() || '';

        for (const frame of frames) {
          const line = frame.trim();
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;
          try {
            const payload = JSON.parse(jsonStr) as {
              delta?: string;
              error?: string;
              done?: boolean;
            };
            if (payload.delta) {
              assembled += payload.delta;
              setStreamingText(assembled);
            } else if (payload.error) {
              streamError = payload.error;
            }
          } catch {
            // Ignore malformed keepalive chunk
          }
        }
      }

      if (assembled.trim()) {
        appendChatMessage({
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: assembled.trim(),
          timestamp: new Date().toISOString(),
        });
      } else {
        appendChatMessage({
          id: `e_${Date.now()}`,
          role: 'assistant',
          text: streamError || 'No reply received. Please try asking again.',
          timestamp: new Date().toISOString(),
          isError: true,
        });
      }
    } catch (err) {
      const timedOut = err instanceof Error && err.name === 'AbortError';
      appendChatMessage({
        id: `e_${Date.now()}`,
        role: 'assistant',
        text: timedOut
          ? 'The reply took too long. Please try again with a shorter question.'
          : 'Network error while connecting to the assistant. Please check your connection and retry.',
        timestamp: new Date().toISOString(),
        isError: true,
      });
    } finally {
      window.clearTimeout(timeoutId);
      setStreamingText('');
      setIsSending(false);
    }
  };

  const isProductPage = currentPath.startsWith('/product/');

  return (
    <div
      className={`fixed right-4 sm:right-5 z-40 transition-transform duration-200 ${
        isProductPage && !isChatOpen
          ? 'bottom-[74px] md:bottom-5'
          : 'bottom-4 sm:bottom-5'
      }`}
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      {!isChatOpen ? (
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          aria-label="Open AURA Shopping Assistant"
          className="h-11 sm:h-12 px-4 sm:px-5 bg-rainbow-animated text-white rounded-full shadow-xl flex items-center gap-2 transition-transform hover:scale-[1.03] cursor-pointer"
        >
          <MessageSquare className="w-4 h-4 shrink-0" strokeWidth={2} />
          <span className="text-xs sm:text-sm font-semibold whitespace-nowrap">
            AURA Shopping Assistant
          </span>
        </button>
      ) : (
        <section
          aria-label="AURA Shopping Assistant chat"
          className="w-[calc(100vw-2rem)] sm:w-[390px] h-[540px] max-h-[calc(100dvh-2.5rem)] bg-[#161133] border border-[#352A68] rounded-sm shadow-2xl flex flex-col overflow-hidden animate-fade-up"
        >
          {/* Chat Header */}
          <div className="px-4 py-3.5 bg-blue-purple text-white flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <h2 className="font-display text-sm font-semibold truncate">
                AURA Shopping Assistant
              </h2>
              <p className="text-[11px] text-white/80 truncate">
                Simple English & Roman Urdu
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={clearChatHistory}
                aria-label="Clear chat history"
                title="Clear chat"
                className="w-8 h-8 flex items-center justify-center text-[#B9B1DE] hover:text-white transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                aria-label="Close chat"
                className="w-8 h-8 flex items-center justify-center text-[#B9B1DE] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Active Product Context Bar */}
          {currentProduct && (
            <div className="px-4 py-2 bg-[#1C153E] border-b border-[#352A68] flex items-center justify-between text-xs shrink-0">
              <span className="text-[#C8BFEF] truncate">
                Viewing <strong className="text-[#F8F7FF]">{currentProduct.name}</strong>
              </span>
              <span className="font-semibold text-[#F8F7FF] tabular-nums shrink-0 ml-2">
                {formatPKR(currentProduct.salePrice)}
              </span>
            </div>
          )}

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto smooth-scroll-panel px-4 py-4 space-y-3 bg-[#161133]">
            {chatHistory.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 text-sm leading-relaxed rounded-sm ${
                    msg.role === 'user'
                      ? 'bg-blue-purple text-white'
                      : msg.isError
                      ? 'bg-[#3B1224] text-[#FDA4AF] border border-[#7F1D3A]'
                      : 'bg-[#1C153E] text-[#F8F7FF]'
                  }`}
                >
                  {msg.role === 'assistant'
                    ? renderFormattedText(msg.text, (href) => {
                        navigate(href);
                        if (window.innerWidth < 640) setChatOpen(false);
                      })
                    : msg.text}
                </div>
              </div>
            ))}

            {/* Live streaming reply bubble */}
            {streamingText && (
              <div className="flex justify-start">
                <div className="max-w-[85%] px-3.5 py-2.5 text-sm leading-relaxed rounded-sm bg-[#1C153E] text-[#F8F7FF]">
                  {renderFormattedText(streamingText, (href) => {
                    navigate(href);
                    if (window.innerWidth < 640) setChatOpen(false);
                  })}
                </div>
              </div>
            )}

            {isSending && !streamingText && (
              <div className="flex justify-start">
                <div className="bg-[#1C153E] px-4 py-3 rounded-sm flex items-center gap-1.5" aria-label="Typing">
                  <span className="w-1.5 h-1.5 bg-[#C084FC] rounded-full typing-dot-1" />
                  <span className="w-1.5 h-1.5 bg-[#C084FC] rounded-full typing-dot-2" />
                  <span className="w-1.5 h-1.5 bg-[#C084FC] rounded-full typing-dot-3" />
                </div>
              </div>
            )}
          </div>

          {/* Quick Suggestion Buttons */}
          <div className="px-3 py-2 border-t border-[#2A2054] flex gap-1.5 overflow-x-auto no-scrollbar shrink-0">
            {suggestions.map((q) => (
              <button
                key={q}
                type="button"
                disabled={isSending}
                onClick={() => sendMessage(q)}
                className="text-xs px-2.5 py-1.5 bg-[#1C153E] hover:bg-[#2D225C] text-[#F8F7FF] rounded-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-3 border-t border-[#352A68] flex items-center gap-2 shrink-0 bg-[#161133]"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about shoes, sizes, or prices..."
              className="flex-1 min-w-0 h-10 px-3 text-sm bg-[#1C153E] text-[#F8F7FF] placeholder:text-[#8E82BD] rounded-sm outline-none focus:ring-2 focus:ring-[#7C3AED]"
              disabled={isSending}
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              aria-label="Send message"
              className="w-10 h-10 bg-rainbow-animated disabled:opacity-40 text-white rounded-sm flex items-center justify-center shrink-0 transition-opacity cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
};
