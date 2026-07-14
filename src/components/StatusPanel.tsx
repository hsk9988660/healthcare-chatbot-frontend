import type { BudgetResponse, ConnectionStatus } from "../types";

interface Props {
  status: ConnectionStatus;
  budget: BudgetResponse | null;
  facilityName: string;
}

export function StatusPanel({ status, budget, facilityName }: Props) {
  const pct =
    budget && budget.total_spent
      ? Math.min(100, (budget.total_spent / 4.5) * 100)
      : 0;

  return (
    <aside className="status-panel">
      <div className="status-panel__header">
        <span className={`status-dot status-dot--${status}`} aria-hidden="true" />
        <div>
          <div className="status-panel__facility">{facilityName}</div>
          <div className="status-panel__connection">
            {status === "online" && "Connected"}
            {status === "checking" && "Connecting…"}
            {status === "offline" && "Unavailable"}
          </div>
        </div>
      </div>

      {budget && (
        <div className="budget-widget">
          <div className="budget-widget__label">Session budget</div>
          <div className="budget-bar">
            <div className="budget-bar__fill" style={{ width: `${pct}%` }} />
          </div>
          <div className="budget-widget__value">{budget.summary}</div>
        </div>
      )}

      <div className="status-panel__note">
        <strong>What this assistant can help with:</strong>
        <ul>
          <li>Department locations & hours</li>
          <li>Appointment & cancellation policy</li>
          <li>Insurance & billing questions</li>
          <li>Visitor & parking information</li>
        </ul>
        <strong>What it can't do:</strong>
        <ul>
          <li>Diagnose symptoms</li>
          <li>Interpret test results</li>
          <li>Recommend treatment</li>
        </ul>
      </div>
    </aside>
  );
}
