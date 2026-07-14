import type { AnswerResponse, BudgetResponse } from "./types";

// Set via .env: VITE_API_BASE_URL=https://your-lambda-url.lambda-url.us-east-1.on.aws
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

if (!API_BASE_URL) {
  // eslint-disable-next-line no-console
  console.warn(
    "VITE_API_BASE_URL is not set. Create a .env file — see .env.example."
  );
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      detail = body.detail || detail;
    } catch {
      // response wasn't JSON, keep statusText
    }
    throw new ApiError(detail, res.status);
  }
  return res.json();
}

export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/health`, {
      method: "GET",
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function askQuestion(
  question: string,
  facilityName?: string
): Promise<AnswerResponse> {
  const res = await fetch(`${API_BASE_URL}/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, facility_name: facilityName }),
  });
  return handleResponse<AnswerResponse>(res);
}

export async function getBudget(): Promise<BudgetResponse> {
  const res = await fetch(`${API_BASE_URL}/budget`, { method: "GET" });
  return handleResponse<BudgetResponse>(res);
}
