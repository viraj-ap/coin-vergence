/**
 * Utility functions for chatbot operations
 * Handles message transformations and API communication
 */

import {
  ChatAPIRequest,
  ChatAPIResponse,
  ChatHistoryItem,
  Message,
} from "./types";

/**
 * Converts client Message type to API ChatHistoryItem
 */
export function messageToHistoryItem(message: Message): ChatHistoryItem {
  return {
    role: message.sender === "user" ? "user" : "assistant",
    text: message.text,
  };
}

/**
 * Sends a message to the chatbot API
 */
export async function sendChatMessage(
  message: string,
  history: Message[]
): Promise<ChatAPIResponse> {
  const request: ChatAPIRequest = {
    message: message.trim(),
    history: history.map(messageToHistoryItem),
  };

  const response = await fetch("/api/chatbot", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    let errorMessage = `Server error: ${response.status}`;
    try {
      const errorData = await response.json();
      errorMessage = errorData?.error || errorData?.message || errorMessage;
    } catch (e) {
      // Continue with default error message
    }
    throw new Error(errorMessage);
  }

  return await response.json();
}

/**
 * Formats currency values for display
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount);
}

/**
 * Validates message before sending
 */
export function validateMessage(
  message: string,
  maxLength: number = 500
): string | null {
  if (!message || !message.trim()) {
    return "Message cannot be empty";
  }
  if (message.length > maxLength) {
    return `Message cannot exceed ${maxLength} characters`;
  }
  return null;
}

/**
 * Generates a unique message ID
 */
export function generateMessageId(): number {
  return Date.now() + Math.random();
}

/**
 * Scrolls element to bottom smoothly
 */
export function scrollToBottom(element: HTMLElement | null): void {
  if (element) {
    setTimeout(() => {
      element.scrollTop = element.scrollHeight;
    }, 0);
  }
}
