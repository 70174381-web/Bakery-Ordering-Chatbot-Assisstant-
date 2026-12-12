import React, { useState, useRef, useEffect } from 'react';
import { Send, RefreshCw, Mic, Sparkles } from 'lucide-react';
import { ChatMessage } from '../types';

interface ChatContainerProps {
  messages: ChatMessage[];
  isLoading: boolean;
  onSendMessage: (text: string) => void;
  onResetChat: () => void;
  quickPrompts: string[];
}

export const ChatContainer: React.FC<ChatContainerProps> = ({
  messages,
  isLoading,
  onSendMessage,
  onResetChat,
  quickPrompts,
}) => {
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isLoading) return;
    onSendMessage(inputText.trim());
    setInputText('');
  };

  const handleQuickClick = (prompt: string) => {
    if (isLoading) return;
    onSendMessage(prompt);
  };

  const handleToggleRecord = () => {
    if (isRecording) {
      setIsRecording(false);
    } else {
      setIsRecording(true);
      setTimeout(() => {
        setInputText("I would like to order a dozen chocolate chip cookies and 4 cupcakes for pickup tomorrow at 3pm.");
        setIsRecording(false);
      }, 2000);
    }
  };

  const addEmoji = (emoji: string) => {
    setInputText((prev) => prev + emoji);
  };

  return (
    <div className="bg-white border border-[#E5E2DB] shadow-xs flex flex-col h-full">
      {/* Chat Sub-Header */}
      <div className="p-4 bg-[#FAF9F6] border-b border-[#E5E2DB] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#E8D5D0] flex items-center justify-center text-[#BF6A4E] text-base font-bold font-serif">
            V
          </div>
          <div>
            <h3 className="font-serif font-bold text-[#2C2621] text-base tracking-tight">
              Vendel Order Support
            </h3>
            <p className="text-[10px] font-sans uppercase tracking-[0.18em] text-[#8C847F]">
              Direct Bakery Assistance
            </p>
          </div>
        </div>

        <button
          onClick={onResetChat}
          className="px-3 py-1.5 bg-white hover:bg-[#E8D5D0]/40 text-[#2C2621] text-[11px] font-sans font-semibold uppercase tracking-wider border border-[#E5E2DB] transition-colors flex items-center gap-1.5 shadow-2xs"
          title="Start fresh conversation"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#8C847F]" />
          <span className="hidden sm:inline">New Order</span>
        </button>
      </div>

      {/* Messages Thread */}
      <div className="flex-1 p-5 sm:p-6 overflow-y-auto space-y-6 bg-[#FAF9F6] bg-[radial-gradient(#E5E2DB_1px,transparent_1px)] [background-size:24px_24px]">
        {messages.map((msg) => {
          const isModel = msg.role === 'model';

          return (
            <div
              key={msg.id}
              className={`flex gap-3 sm:gap-4 max-w-[92%] sm:max-w-[85%] ${
                isModel ? 'mr-auto' : 'ml-auto flex-row-reverse'
              }`}
            >
              {/* Avatar */}
              <div
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shrink-0 font-bold border transition-transform shadow-[0_2px_8px_rgba(44,38,33,0.06)] ${
                  isModel
                    ? 'bg-[#F5ECE7] border-[#E8D5D0] text-[#BF6A4E] font-serif text-base'
                    : 'bg-[#2C2621] border-[#423932] text-amber-100 font-sans text-xs font-semibold tracking-wider'
                }`}
              >
                {isModel ? 'V' : 'YOU'}
              </div>

              {/* Message Content Block */}
              <div className={`max-w-[440px] ${isModel ? 'text-left' : 'text-right'}`}>
                <div className={`flex items-center gap-1.5 text-[10px] font-sans uppercase tracking-[0.22em] text-[#8C847F] mb-1.5 ${isModel ? 'justify-start' : 'justify-end'}`}>
                  {isModel && <span className="w-1.5 h-1.5 rounded-full bg-[#BF6A4E]/60 inline-block" />}
                  <span>{isModel ? 'Vendel Bakery' : 'Customer'}</span>
                  <span>•</span>
                  <span>{msg.timestamp}</span>
                </div>

                <div
                  className={`p-4 sm:p-5.5 text-sm sm:text-base leading-relaxed relative border transition-all ${
                    isModel
                      ? msg.isError
                        ? 'bg-rose-50/90 text-rose-950 border-rose-200/90 shadow-[0_4px_12px_rgba(225,29,72,0.06)] font-sans'
                        : 'bg-white text-[#2C2621] border-[#E2DDD5] border-l-4 border-l-[#BF6A4E] font-serif shadow-[0_4px_16px_rgba(44,38,33,0.05)]'
                      : 'bg-[#BF6A4E] text-white border-[#A8583D] border-r-4 border-r-[#2C2621] font-serif italic shadow-[0_4px_16px_rgba(191,106,78,0.2)]'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                </div>
              </div>
            </div>
          );
        })}

        {/* Loading Indicator */}
        {isLoading && (
          <div className="flex gap-3 sm:gap-4 mr-auto max-w-[85%]">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#F5ECE7] border border-[#E8D5D0] text-[#BF6A4E] font-serif font-bold text-base flex items-center justify-center shrink-0 shadow-[0_2px_8px_rgba(44,38,33,0.06)]">
              V
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-[10px] font-sans uppercase tracking-[0.22em] text-[#8C847F] mb-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#BF6A4E] animate-ping" />
                <span>Vendel Bakery</span>
                <span>•</span>
                <span>Crafting response</span>
              </div>
              <div className="p-4 bg-white border border-[#E2DDD5] border-l-4 border-l-[#BF6A4E] text-[#2C2621] text-sm flex items-center gap-3 shadow-[0_4px_16px_rgba(44,38,33,0.05)]">
                <span className="font-serif italic text-[#8C847F]">Preparing response...</span>
                <div className="flex gap-1 items-center">
                  <span className="w-1.5 h-1.5 bg-[#BF6A4E] rounded-full animate-bounce delay-100" />
                  <span className="w-1.5 h-1.5 bg-[#BF6A4E] rounded-full animate-bounce delay-200" />
                  <span className="w-1.5 h-1.5 bg-[#BF6A4E] rounded-full animate-bounce delay-300" />
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion Quick Chips */}
      {quickPrompts.length > 0 && (
        <div className="px-4 py-2.5 bg-[#FAF9F6] border-t border-[#E5E2DB] overflow-x-auto whitespace-nowrap flex gap-2 text-xs">
          <span className="text-[10px] font-sans uppercase tracking-widest text-[#8C847F] py-1 flex items-center gap-1 shrink-0">
            <Sparkles className="w-3 h-3 text-[#BF6A4E]" /> Quick Prompts:
          </span>
          {quickPrompts.map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => handleQuickClick(prompt)}
              disabled={isLoading}
              className="px-3 py-1 bg-white hover:bg-[#E8D5D0]/40 text-[#2C2621] text-[11px] font-sans font-medium uppercase tracking-wider border border-[#E5E2DB] transition-colors shrink-0 disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Emoji Picker Bar */}
      <div className="px-4 py-1.5 bg-white border-t border-[#E5E2DB] flex items-center gap-2 text-xs">
        <span className="text-[10px] font-sans uppercase tracking-widest text-[#8C847F]">Emojis:</span>
        {['🧁', '🍪', '🍫', '🍰', '☕', '✨', '💛'].map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => addEmoji(emoji)}
            className="px-1.5 py-0.5 hover:bg-[#E8D5D0]/40 transition-colors text-sm"
          >
            {emoji}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="p-3 bg-[#FAF9F6] border-t border-[#E5E2DB] flex items-center gap-2">
        <button
          type="button"
          onClick={handleToggleRecord}
          className={`p-3 border text-[#2C2621] transition-all ${
            isRecording
              ? 'bg-[#BF6A4E] text-white border-[#BF6A4E] animate-pulse'
              : 'bg-white hover:bg-[#E8D5D0]/30 border-[#E5E2DB]'
          }`}
          title="Simulate Voice Input"
        >
          <Mic className="w-4 h-4" />
        </button>

        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={
            isRecording
              ? "Listening to your order..."
              : "Type your message here..."
          }
          disabled={isLoading}
          className="flex-1 bg-white border border-[#E5E2DB] px-4 py-3 font-serif text-sm sm:text-base text-[#2C2621] outline-none focus:border-[#BF6A4E] shadow-2xs italic placeholder-[#8C847F] transition-all"
        />

        <button
          type="submit"
          disabled={!inputText.trim() || isLoading}
          className="bg-[#2C2621] hover:bg-[#BF6A4E] disabled:bg-[#E5E2DB] text-white disabled:text-[#8C847F] px-5 py-3 text-xs font-sans uppercase tracking-widest transition-colors font-bold disabled:cursor-not-allowed flex items-center gap-1.5"
          id="send-message-button"
        >
          <span>Send</span>
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};
