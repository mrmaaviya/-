import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Send, HelpCircle, Sparkles, Loader2, RefreshCw } from "lucide-react";
import { Message } from "../types";

const SUGGESTED_QUESTIONS = [
  { text: "قرآن و سنت کی روشنی میں بہترین اسلامی معاشرہ کیسے تشکیل پا سکتا ہے؟", tag: "مثالی معاشرہ" },
  { text: "دینی احکامات میں علم حاصل کرنے کے بعد عمل کی کیا اہمیت ہے؟", tag: "علم و عمل" },
  { text: "جدید معاشی مسائل اور سودی نظام سے بچنے کے متبادل کیا ہیں؟", tag: "معاشی رہنمائی" },
  { text: "نوجوان نسل کی اخلاقی تربیت اور کردار سازی کے لیے کیا اقدامات کیے جائیں؟", tag: "اصلاح و اخلاق" }
];

export default function AIAdvisor() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      text: "السلام علیکم ورحمۃ اللہ وبرکاتہ! میں آپ کا ڈیجیٹل 'علمی و شرعی مشیر' ہوں۔ میں آپ کے لیے علمی و روحانی، دینی و شرعی، اصلاحی و اخلاقی، سیاسی و سماجی اور معاشی موضوعات پر قرآن و سنت کی روشنی میں مخلصانہ تعلیمی و تحقیقی رہنمائی پیش کروں گا۔ آپ مجھ سے معاشرتی اصلاح، شرعی احکامات، اخلاقی قدروں اور دورِ حاضر کے سماجی و معاشی مسائل کے بارے میں کوئی بھی سوال پوچھ سکتے ہیں۔ اللہ رب العزت ہم سب کو علم و عمل کا پیکر بنائے۔",
      sender: "advisor",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSend = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed) return;

    setInput("");
    setIsLoading(true);

    const userMsg: Message = {
      id: `msg-${Date.now()}`,
      text: trimmed,
      sender: "user",
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);

    try {
      // Package recent history (limit to last 6 messages to stay fast and accurate)
      const chatHistory = messages.slice(-6);

      const response = await fetch("/api/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          chatHistory
        })
      });

      const data = await response.json();

      const advisorMsg: Message = {
        id: `msg-${Date.now() + 1}`,
        text: data.response || "معذرت، جواب تیار کرنے میں دشواری پیش آئی۔ برائے مہربانی دوبارہ کوشش کریں۔",
        sender: "advisor",
        timestamp: new Date()
      };

      setMessages(prev => [...prev, advisorMsg]);
    } catch (error) {
      console.error("AI Advisor Error:", error);
      const errorMsg: Message = {
        id: `msg-${Date.now() + 1}`,
        text: "رابطے میں خرابی پیش آئی ہے۔ براہ کرم یقینی بنائیں کہ سرور فعال ہے اور دوبارہ کوشش کریں۔",
        sender: "advisor",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetChat = () => {
    setMessages([
      {
        id: "welcome",
        text: "السلام علیکم ورحمۃ اللہ وبرکاتہ! میں آپ کا ڈیجیٹل 'علمی و شرعی مشیر' ہوں۔ میں آپ کے لیے علمی و روحانی، دینی و شرعی، اصلاحی و اخلاقی، سیاسی و سماجی اور معاشی موضوعات پر قرآن و سنت کی روشنی میں مخلصانہ تعلیمی و تحقیقی رہنمائی پیش کروں گا۔ آپ مجھ سے معاشرتی اصلاح، شرعی احکامات، اخلاقی قدروں اور دورِ حاضر کے سماجی و معاشی مسائل کے بارے میں کوئی بھی سوال پوچھ سکتے ہیں۔ اللہ رب العزت ہم سب کو علم و عمل کا پیکر بنائے۔",
        sender: "advisor",
        timestamp: new Date()
      }
    ]);
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col h-[650px] bg-white rounded-3xl border border-emerald-100 shadow-sm overflow-hidden" id="advisor-chat-container">
      
      {/* Header Banner */}
      <div className="bg-[#064E3B] p-4 md:p-5 text-white flex items-center justify-between border-b border-emerald-800">
        <button
          onClick={handleResetChat}
          id="btn-reset-chat"
          className="p-2 hover:bg-emerald-800 rounded-xl transition-all cursor-pointer text-emerald-100 flex items-center gap-1.5 text-xs"
          title="نیا سوال و جواب شروع کریں"
        >
          <RefreshCw size={14} />
          <span className="urdu-text">نئی گفتگو</span>
        </button>

        <div className="flex items-center gap-3 text-right">
          <div>
            <h3 className="font-bold text-base md:text-lg text-amber-300 urdu-text leading-tight">علمی و شرعی رہنما (AI مشیر)</h3>
            <p className="text-[10px] md:text-xs text-emerald-200 urdu-text leading-tight">قرآن و سنت کی روشنی میں مستند فکری رہنمائی</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-emerald-800 flex items-center justify-center border border-emerald-750">
            <Sparkles className="text-amber-300 w-5 h-5 animate-pulse" />
          </div>
        </div>
      </div>

      {/* Suggested Questions Quick Grids */}
      {messages.length <= 1 && (
        <div className="bg-emerald-50/40 p-4 border-b border-emerald-100/50">
          <p className="text-xs text-emerald-900 text-right font-medium urdu-text mb-2 flex items-center justify-end gap-1.5">
            <span>کسی ایک موضوع پر کلک کر کے فوری رہنمائی حاصل کریں:</span>
            <HelpCircle size={14} className="text-emerald-700" />
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2" id="suggested-questions-grid">
            {SUGGESTED_QUESTIONS.map((q, idx) => (
              <button
                key={idx}
                id={`suggested-q-${idx}`}
                onClick={() => handleSend(q.text)}
                className="p-2 bg-white hover:bg-emerald-100 hover:border-emerald-300 text-right rounded-xl border border-emerald-100 transition-all text-xs text-emerald-950 shadow-sm font-medium cursor-pointer"
              >
                <div className="text-[10px] font-bold text-amber-600 mb-0.5 font-sans">{q.tag}</div>
                <div className="urdu-text text-[11px] leading-relaxed">{q.text}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Conversation Log area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 bg-emerald-50/10 scroll-smooth">
        {messages.map((msg) => {
          const isUser = msg.sender === "user";
          return (
            <div
              key={msg.id}
              className={`flex w-full ${isUser ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] md:max-w-[75%] rounded-2xl p-4 md:p-5 shadow-sm text-right ${
                  isUser
                    ? "bg-[#064E3B] text-white rounded-br-none"
                    : "bg-white text-emerald-950 border border-emerald-100/50 rounded-bl-none"
                }`}
              >
                <div className="urdu-text text-[13px] md:text-[14px] leading-relaxed whitespace-pre-wrap select-text">
                  {msg.text}
                </div>
                <div
                  className={`text-[9px] mt-2 font-mono ${
                    isUser ? "text-emerald-200 text-left" : "text-gray-400 text-right"
                  }`}
                >
                  {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </div>
              </div>
            </div>
          );
        })}

        {/* Loading Bubble */}
        {isLoading && (
          <div className="flex w-full justify-start">
            <div className="bg-white text-emerald-950 border border-emerald-100 rounded-2xl rounded-bl-none p-5 shadow-sm max-w-[75%] text-right flex items-center gap-3">
              <Loader2 className="animate-spin text-amber-500 w-5 h-5" />
              <span className="urdu-text text-sm text-emerald-900 font-medium">علمی و شرعی مشیر غور فرما رہے ہیں، جواب تیار ہو رہا ہے...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Message input panel */}
      <div className="bg-white p-4 border-t border-emerald-100/50 flex items-center gap-3">
        <button
          onClick={() => handleSend(input)}
          id="btn-submit-ai-query"
          disabled={isLoading || !input.trim()}
          className={`p-3.5 rounded-2xl transition-all cursor-pointer flex items-center justify-center ${
            isLoading || !input.trim()
              ? "bg-gray-100 text-gray-300 cursor-not-allowed"
              : "bg-amber-500 text-white hover:bg-amber-600 shadow-md active:scale-95"
          }`}
        >
          <Send size={18} className="transform rotate-180" />
        </button>

        <input
          type="text"
          id="input-ai-query"
          placeholder="اصلاحی، دینی، شرعی، سماجی یا معاشی مسائل کے بارے میں پوچھیں..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend(input)}
          disabled={isLoading}
          className="flex-1 p-3 border border-emerald-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-800 text-right urdu-text text-emerald-950 bg-emerald-50/10 placeholder-emerald-800/40 text-sm md:text-base"
        />
      </div>

      <div className="bg-emerald-50/20 text-center py-2 px-4 border-t border-emerald-50 text-[10px] text-emerald-800 urdu-text">
        توجہ فرمائیں: یہ مشیر جیمنی آرٹیفیشل انٹیلیجنس کے ذریعے جوابات تیار کرتا ہے، اسے ایک تعلیمی اور معلوماتی رہنمائی کے طور پر استعمال کریں۔
      </div>
    </div>
  );
}
