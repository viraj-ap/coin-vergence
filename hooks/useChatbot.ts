/**
 * Custom hook for managing chatbot state and logic
 * Handles message sending, history, and error management
 */

"use client";

import {
  generateMessageId,
  scrollToBottom,
  sendChatMessage,
  validateMessage,
} from "@/lib/chatbot-utils";
import { Message } from "@/lib/types";
import { useState, useCallback, useRef } from "react";

export interface UseChatbotOptions {
  initialMessage?: string;
  maxHistoryLength?: number;
  messageMaxLength?: number;
  onError?: (error: string) => void;
}

export function useChatbot(options: UseChatbotOptions = {}) {
  const {
    initialMessage = "Hi! I'm Coin-Verse. How can I help you with your finances today?",
    maxHistoryLength = 50,
    messageMaxLength = 500,
    onError,
  } = options;

  const [messages, setMessages] = useState<Message[]>([
    { id: generateMessageId(), sender: "bot", text: initialMessage },
  ]);
  const [input, setInput] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  /**
   * Adds a new message to the chat
   */
  const addMessage = useCallback(
    (sender: "user" | "bot", text: string) => {
      const newMessage: Message = {
        id: generateMessageId(),
        sender,
        text,
        timestamp: Date.now(),
      };
      setMessages((prev) => {
        const updated = [...prev, newMessage];
        // Keep only recent messages if exceeding limit
        return updated.length > maxHistoryLength
          ? updated.slice(-maxHistoryLength)
          : updated;
      });
    },
    [maxHistoryLength]
  );

  /**
   * Handles sending a message
   */
  const sendMessage = useCallback(
    async (messageText?: string) => {
      const textToSend = messageText || input.trim();

      // Validate message
      const validationError = validateMessage(textToSend, messageMaxLength);
      if (validationError) {
        setError(validationError);
        onError?.(validationError);
        return;
      }

      setError(null);
      setInput("");
      addMessage("user", textToSend);
      setLoading(true);

      try {
        const response = await sendChatMessage(textToSend, messages);
        addMessage("bot", response.reply);
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to send message";
        addMessage("bot", `Error: ${errorMessage}`);
        setError(errorMessage);
        onError?.(errorMessage);
      } finally {
        setLoading(false);
      }
    },
    [input, messages, messageMaxLength, onError, addMessage]
  );

  /**
   * Clears all messages
   */
  const clearChat = useCallback(() => {
    setMessages([
      {
        id: generateMessageId(),
        sender: "bot",
        text: "Hi! I'm Coin-Verse. How can I help you with your finances today?",
      },
    ]);
    setInput("");
    setError(null);
  }, []);

  /**
   * Auto-scrolls to latest message
   */
  const scrollToLatest = useCallback(() => {
    scrollToBottom(containerRef.current);
  }, []);

  return {
    messages,
    input,
    loading,
    error,
    containerRef,
    setInput,
    sendMessage,
    clearChat,
    scrollToLatest,
    addMessage,
  };
}
