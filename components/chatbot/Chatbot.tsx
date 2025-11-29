"use client";
import React, { FormEvent, useEffect, useRef, useState } from "react";
import MessageBubble from "./MessageBubble";

type Message = {
  id: number;
  sender: "user" | "bot";
  text: string;
};

export default function Chatbot() {
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, sender: "bot", text: "Hi! I'm Coin-Verse. Ask me anything about your finances." },
  ]);
  const [status, setStatus] = useState<{ live: boolean; keyPresent: boolean; sdkInstalled: boolean } | null>(null);
  const [input, setInput] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // Auto-scroll to latest message
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
    // Fetch API status on mount
    (async () => {
      try {
        const res = await fetch("/api/chatbot/status");
        if (res.ok) {
          const data = await res.json();
          setStatus(data);
        }
      } catch (e) {
      }
    })();
  }, [messages]);

  async function sendMessage(e?: FormEvent) {
    e?.preventDefault();
    const text = input.trim();
    if (!text) return;

    // Add user message to chat
    const userMsg: Message = { id: Date.now(), sender: "user", text };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setLoading(true);

    try {
      // Post to API
      const res = await fetch("/api/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history: messages.map((m) => ({ role: m.sender === "user" ? "user" : "assistant", text: m.text })) }),
      });

      // Parse response regardless of status
      let parsed: any = null;
      try {
        parsed = await res.json();
      } catch (e) {
      }

      if (!res.ok) {
        const errMsg = parsed?.error || parsed?.message || `Server error: ${res.status}`;
        throw new Error(errMsg);
      }

      const reply = parsed?.reply ?? "(no reply)";
      const botMsg: Message = { id: Date.now() + 1, sender: "bot", text: reply };
      setMessages((m) => [...m, botMsg]);
    } catch (err) {
      const errText = (err as Error)?.message ?? "Sorry, something went wrong.";
      const errMsg: Message = { id: Date.now() + 2, sender: "bot", text: `Error: ${errText}` };
      setMessages((m) => [...m, errMsg]);
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto p-6">
      <div className="bg-white dark:bg-gray-900 shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">Coin-Verse</h3>
            <p className="text-sm text-gray-500">Your personal finance assistant</p>
          </div>
          {/* Status indicator: LIVE or MOCK */}
          <div>
            {status ? (
              status.live ? (
                <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-sm">LIVE</span>
              ) : (
                <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm">MOCK</span>
              )
            ) : (
              <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">...</span>
            )}
          </div>
        </div>

        <div className="h-96 overflow-y-auto p-4 space-y-3 bg-gray-50 dark:bg-gray-800" ref={containerRef}>
          {messages.map((m) => (
            <MessageBubble key={m.id} message={m} />
          ))}
        </div>

        <form onSubmit={sendMessage} className="px-4 py-3 bg-white dark:bg-gray-900 border-t flex gap-3">
          <input
            className="flex-1 px-3 py-2 border rounded-md focus:outline-none focus:ring"
            placeholder="Type your message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
          />
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 text-white rounded-md disabled:opacity-50"
            disabled={loading}
          >
            {loading ? "Sending..." : "Send"}
          </button>
        </form>
      </div>
    </div>
  );
}
