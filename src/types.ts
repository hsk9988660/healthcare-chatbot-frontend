// Types mirroring the FastAPI backend's Pydantic models (app/lambda_handler.py)

export interface SourceInfo {
  source: string;
  page: number | null;
  preview: string;
}

export interface AnswerResponse {
  answer: string;
  sources: SourceInfo[];
  cost_usd: number;
  tokens: number;
}

export interface BudgetResponse {
  summary: string;
  total_spent: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceInfo[];
  cost_usd?: number;
  tokens?: number;
  isEmergency?: boolean;
  timestamp: number;
}

export type ConnectionStatus = "checking" | "online" | "offline";
