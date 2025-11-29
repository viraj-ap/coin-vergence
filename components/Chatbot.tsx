"use client";

import React, { useEffect, useState } from "react";
import { useChatbot } from "@/hooks/useChatbot";
// ...existing code...

/**
 * Global floating chatbot component
 * Appears on all pages with toggle functionality
 */
export default function GlobalChatbot() {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const { messages, input, loading, error, containerRef, setInput, sendMessage, scrollToLatest } = useChatbot();

  useEffect(() => {
    scrollToLatest();
  }, [messages, scrollToLatest]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendMessage();
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 font-sans">
      {/* Chat Window */}
      <div
        className={`absolute bottom-20 right-0 w-80 h-96 bg-white rounded-lg shadow-2xl border border-gray-200 flex flex-col transition-all duration-300 ease-in-out transform origin-bottom-right ${
          isOpen ? "scale-100 opacity-100 pointer-events-auto" : "scale-0 opacity-0 pointer-events-none"
        }`}
        role="dialog"
        aria-hidden={!isOpen}
        aria-label="Coin-Verse Chatbot"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-4 rounded-t-lg flex items-center justify-between">
          <h2 className="font-bold text-lg">Coin-Verse Chatbot</h2>
          <button
            onClick={() => setIsOpen(false)}
            className="text-white hover:bg-blue-800 rounded-full p-1 transition"
            aria-label="Close chatbot"
            type="button"
          >
            {/* Inline XIcon SVG */}
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Messages Container */}
        <div
          ref={containerRef}
          className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50"
          role="log"
          aria-live="polite"
          aria-label="Chat messages"
        >
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[75%] px-3 py-2 rounded-lg text-sm break-words ${
                  m.sender === "user"
                    ? "bg-blue-600 text-white rounded-br-none"
                    : "bg-gray-200 text-gray-900 rounded-bl-none"
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-gray-200 text-gray-900 px-3 py-2 rounded-lg text-sm">
                <span className="inline-block w-2 h-2 bg-gray-500 rounded-full animate-bounce mr-1"></span>
                <span
                  className="inline-block w-2 h-2 bg-gray-500 rounded-full animate-bounce mr-1"
                  style={{ animationDelay: "0.2s" }}
                ></span>
                <span
                  className="inline-block w-2 h-2 bg-gray-500 rounded-full animate-bounce"
                  style={{ animationDelay: "0.4s" }}
                ></span>
              </div>
            </div>
          )}
        </div>

        {/* Error Message */}
        {error && (
          <div className="px-3 py-2 bg-red-50 border-b border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Input Form */}
        <form onSubmit={handleSendMessage} className="border-t border-gray-200 p-3 bg-white rounded-b-lg flex gap-2">
          <input
            type="text"
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            placeholder="Type a message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            aria-label="Message input"
          />
          <button
            type="submit"
            className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition text-sm font-medium"
            disabled={loading}
            aria-label="Send message"
          >
            Send
          </button>
        </form>
      </div>

      {/* Floating Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg flex items-center justify-center transition-all duration-200 hover:scale-110 active:scale-95"
        aria-label={isOpen ? "Close chatbot" : "Open chatbot"}
        type="button"
      >
        {isOpen ? (
          // Inline XIcon SVG
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          // Inline ScrollIcon SVG
          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
            <path d="M8 10a1.5 1.5 0 113 0 1.5 1.5 0 01-3 0zM14 10a1.5 1.5 0 113 0 1.5 1.5 0 01-3 0z" />
            <path fillRule="evenodd" d="M2 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10S2 17.523 2 12zm6-3a4 4 0 118 0 4 4 0 01-8 0z" clipRule="evenodd" />
          </svg>
        )}
      </button>
    </div>
  );
}
