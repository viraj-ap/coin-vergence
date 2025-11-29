export type TransactionType = "income" | "expense";

export type Timeframe = "month" | "year";

export type Period = {year: number; month: number};

export interface Message {
  id: number;
  sender: "user" | "bot";
  text: string;
  timestamp?: number;
}

export interface ChatHistoryItem {
  role: "user" | "assistant";
  text: string;
}

export interface ChatbotConfig {
  apiEndpoint: string;
  botName: string;
  initialMessage: string;
  messageMaxLength?: number;
  historyLimit?: number;
}

export interface ChatAPIRequest {
  message: string;
  history: ChatHistoryItem[];
}

export interface ChatAPIResponse {
  reply: string;
  history: ChatHistoryItem[];
  error?: string;
}

export interface UserData {
  name: string;
  balance: number;
  income: number;
  expenses: number;
  goals: Array<{ target: string; amount: number }>;
}
