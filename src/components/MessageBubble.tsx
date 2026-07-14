import type { ChatMessage } from "../types";

interface Props {
  message: ChatMessage;
}

export function MessageBubble({ message }: Props) {
  const isUser = message.role === "user";

  return (
    <div className={`message-row ${isUser ? "message-row--user" : ""}`}>
      <div
        className={`message-bubble ${
          isUser
            ? "message-bubble--user"
            : message.isEmergency
            ? "message-bubble--emergency"
            : "message-bubble--assistant"
        }`}
      >
        <p className="message-text">{message.content}</p>

        {message.sources && message.sources.length > 0 && (
          <details className="message-sources">
            <summary>
              Sources ({message.sources.length})
            </summary>
            <ul>
              {message.sources.map((s, i) => (
                <li key={i}>
                  <span className="source-name">{s.source}</span>
                  {s.page != null && <span className="source-page"> · p.{s.page}</span>}
                  <span className="source-preview">{s.preview}…</span>
                </li>
              ))}
            </ul>
          </details>
        )}

        {!isUser && !message.isEmergency && message.cost_usd !== undefined && (
          <div className="message-meta">
            ${message.cost_usd.toFixed(5)} · {message.tokens} tokens
          </div>
        )}
      </div>
    </div>
  );
}
