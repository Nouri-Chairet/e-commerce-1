import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send, Sparkles, X } from "lucide-react";
import { api } from "../context/Api";
import ChatBubble from "./ChatBubble";

const STORAGE_KEY = "tradivarus-chatbot-session";

const WELCOME_MESSAGE = {
  id: "welcome",
  role: "assistant",
  content:
    "Salam! I’m your Tunisian heritage guide. Ask me in Arabic, French, or English about traditional products, their history, or what to buy.",
};

function buildInitialState() {
  return {
    sessionId: "",
    messages: [WELCOME_MESSAGE],
  };
}

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [chatState, setChatState] = useState(buildInitialState);
  const scrollRef = useRef(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return;

      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.messages)) return;

      setChatState({
        sessionId: parsed.sessionId || "",
        messages: parsed.messages.length ? parsed.messages : [WELCOME_MESSAGE],
      });
    } catch {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(chatState));
  }, [chatState]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [chatState.messages, isOpen]);

  async function handleSubmit(event) {
    event.preventDefault();

    const trimmed = input.trim();
    if (!trimmed || sending) return;

    const userMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
    };

    const pendingMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "",
      pending: true,
    };

    const nextMessages = [...chatState.messages, userMessage, pendingMessage];
    setInput("");
    setSending(true);
    setChatState((current) => ({
      ...current,
      messages: nextMessages,
    }));

    try {
      const history = chatState.messages
        .filter((message) => !message.pending)
        .slice(-8)
        .map(({ role, content }) => ({ role, content }));

      const res = await api.post("/chatbot/message", {
        sessionId: chatState.sessionId,
        message: trimmed,
        history,
      });

      const assistantMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: res.data?.message || "I could not answer that right now.",
        products: Array.isArray(res.data?.products) ? res.data.products : [],
      };

      setChatState((current) => ({
        sessionId: res.data?.sessionId || current.sessionId,
        messages: current.messages
          .filter((message) => message.id !== pendingMessage.id)
          .concat(assistantMessage),
      }));
    } catch (error) {
      setChatState((current) => ({
        ...current,
        messages: current.messages
          .filter((message) => message.id !== pendingMessage.id)
          .concat({
            id: crypto.randomUUID(),
            role: "assistant",
            content:
              error?.response?.data?.message ||
              "The assistant is temporarily unavailable. Please try again shortly.",
          }),
      }));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      <div
        className={`pointer-events-auto w-[calc(100vw-2rem)] max-w-[420px] origin-bottom-right overflow-hidden rounded-[28px] border border-[#e3d5c0] bg-[linear-gradient(180deg,rgba(255,255,255,0.98),rgba(245,241,232,0.98))] shadow-[0_25px_80px_rgba(26,26,26,0.22)] backdrop-blur-xl transition duration-300 ${
          isOpen
            ? "translate-y-0 scale-100 opacity-100"
            : "pointer-events-none translate-y-4 scale-95 opacity-0"
        }`}
      >
        <div className="border-b border-[#eadfce] bg-[linear-gradient(135deg,#800020,#a22c45)] px-5 py-4 text-white">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-white/80">
                <Sparkles className="h-3.5 w-3.5" />
                Tunisian guide
              </p>
              <h2 className="mt-1 text-lg font-semibold text-white">Cultural Chat Assistant</h2>
              <p className="mt-1 text-sm text-white/80">
                Heritage answers plus live product suggestions.
              </p>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="rounded-full border border-white/20 p-2 text-white/90 transition hover:bg-white/10"
              aria-label="Close chatbot"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div ref={scrollRef} className="max-h-[58vh] space-y-4 overflow-y-auto px-4 py-4">
          {chatState.messages.map((message) => (
            <ChatBubble key={message.id} message={message} />
          ))}
        </div>

        <form onSubmit={handleSubmit} className="border-t border-[#eadfce] bg-white/80 p-4">
          <div className="flex items-end gap-3 rounded-[22px] border border-[#e3d5c0] bg-white px-3 py-3 shadow-inner">
            <textarea
              rows={1}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about Chachiya, burnous, fouta, pottery..."
              className="max-h-28 min-h-[24px] flex-1 resize-none bg-transparent text-sm text-[#1a1a1a] outline-none placeholder:text-[#1a1a1a]/40"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#800020] text-white transition hover:bg-[#5e0018] disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-xs text-[#1a1a1a]/45">
            Works in Arabic, French, and English. Responses use live catalog context.
          </p>
        </form>
      </div>

      <button
        onClick={() => setIsOpen((value) => !value)}
        className="pointer-events-auto inline-flex items-center gap-3 rounded-full bg-[linear-gradient(135deg,#800020,#a22c45)] px-5 py-3 text-white shadow-[0_18px_50px_rgba(128,0,32,0.35)] transition hover:scale-[1.02] hover:shadow-[0_22px_60px_rgba(128,0,32,0.4)]"
        aria-expanded={isOpen}
        aria-label="Open chatbot"
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/12">
          <MessageCircle className="h-5 w-5" />
        </span>
        <span className="pr-1 text-left">
          <span className="block text-sm font-semibold">Ask Tradivarus AI</span>
          <span className="block text-xs text-white/75">Culture, products, styling</span>
        </span>
      </button>
    </div>
  );
}
