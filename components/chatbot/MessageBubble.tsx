"use client";

import { Message } from "@/types/chatbot";

interface MessageBubbleProps {
  message: Message;
}

/**
 * Reusable message bubble component
 * Displays user and bot messages with consistent styling
 */
export default function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.sender === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[80%] px-4 py-2 rounded-lg text-sm break-words ${
          isUser
            ? "bg-blue-600 text-white rounded-br-none"
            : "bg-gray-200 text-gray-900 rounded-bl-none"
        }`}
        role={isUser ? "complementary" : "status"}
        aria-label={`${isUser ? "Your" : "Bot"} message: ${message.text}`}
      >
        {message.text}
      </div>
    </div>
  );
}
