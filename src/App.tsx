import { useEffect, useRef, useState } from "react";
import { askQuestion, checkHealth, getBudget, ApiError } from "./api";
import type { ChatMessage, BudgetResponse, ConnectionStatus } from "./types";
import { DisclaimerBanner } from "./components/DisclaimerBanner";
import { MessageBubble } from "./components/MessageBubble";
import { InputBar } from "./components/InputBar";
import { StatusPanel } from "./components/StatusPanel";
import "./App.css";

const FACILITY_NAME = import.meta.env.VITE_FACILITY_NAME || "General Health Clinic";

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content: `Hi, I'm the virtual assistant for ${FACILITY_NAME}. Ask me about hours, departments, appointments, insurance, or visitor policies.`,
  timestamp: Date.now(),
};

function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<ConnectionStatus>("checking");
  const [budget, setBudget] = useState<BudgetResponse | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      const ok = await checkHealth();
      if (cancelled) return;
      setStatus(ok ? "online" : "offline");
    }

    poll();
    const interval = setInterval(poll, 30000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, pending]);

  async function refreshBudget() {
    try {
      const b = await getBudget();
      setBudget(b);
    } catch {
      // non-critical — leave last known budget in place
    }
  }

  async function handleSend(text: string) {
    const userMsg: ChatMessage = {
      id: makeId(),
      role: "user",
      content: text,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setPending(true);

    try {
      const result = await askQuestion(text, FACILITY_NAME);
      const isEmergency = result.cost_usd === 0 && result.tokens === 0;

      const assistantMsg: ChatMessage = {
        id: makeId(),
        role: "assistant",
        content: result.answer,
        sources: result.sources,
        cost_usd: result.cost_usd,
        tokens: result.tokens,
        isEmergency,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
      refreshBudget();
    } catch (err) {
      const message =
        err instanceof ApiError && err.status === 402
          ? "This assistant has reached its budget limit for now. Please contact the facility directly."
          : "Something went wrong reaching the assistant. Please try again in a moment.";

      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          role: "assistant",
          content: message,
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <button
          className="sidebar-toggle"
          onClick={() => setSidebarOpen((v) => !v)}
          aria-label="Toggle information panel"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <h1 className="app-title">{FACILITY_NAME}</h1>
        <span className={`status-dot status-dot--${status}`} aria-hidden="true" />
      </header>

      <div className="app-body">
        <div className={`sidebar-wrap ${sidebarOpen ? "sidebar-wrap--open" : ""}`}>
          <StatusPanel status={status} budget={budget} facilityName={FACILITY_NAME} />
        </div>

        <main className="chat-column">
          <DisclaimerBanner />

          <div className="message-list" ref={scrollRef}>
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
            {pending && (
              <div className="message-row">
                <div className="message-bubble message-bubble--assistant message-bubble--typing">
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                </div>
              </div>
            )}
          </div>

          <InputBar onSend={handleSend} disabled={pending || status === "offline"} />
        </main>
      </div>
    </div>
  );
}

export default App;
