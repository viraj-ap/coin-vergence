"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner"; // you already imported Toaster in layout

type FormState = {
  date: string; // ISO-ish string from input[type=datetime-local]
  description: string;
  category: string;
  userEmail?: string;
  telegramChatId?: string;
};

export default function ReminderForm() {
  const [form, setForm] = useState<FormState>({
    // default date to now truncated to minutes for datetime-local
    date: new Date().toISOString().slice(0, 16),
    description: "",
    category: "",
    userEmail: "",
    telegramChatId: "",
  });
  const [loading, setLoading] = useState(false);

  function onChange<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((s) => ({ ...s, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!form.date || !form.description || !form.category) {
      toast.error("Please fill date, description and category.");
      return;
    }

    setLoading(true);
    try {
      // convert datetime-local value to ISO string to ensure server stores correct Date
      const payload = {
        ...form,
        date: new Date(form.date).toISOString(),
      };

      const res = await fetch("/api/reminder/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // send cookies so Clerk auth works with server route
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        console.error("create reminder error", err);
        toast.error(err?.error ?? "Failed to save reminder");
      } else {
        toast.success("Reminder saved ✅");
        // optionally reset form or leave as-is
      }
    } catch (err) {
      console.error(err);
      toast.error("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-xl space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1">Date & time</label>
        <input
          required
          type="datetime-local"
          value={form.date}
          onChange={(e) => onChange("date", e.target.value)}
          className="w-full rounded-md border px-3 py-2"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Description</label>
        <input
          required
          type="text"
          value={form.description}
          onChange={(e) => onChange("description", e.target.value)}
          placeholder="Pay rent, Meeting, ..." 
          className="w-full rounded-md border px-3 py-2"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Category</label>
        <input
          required
          type="text"
          value={form.category}
          onChange={(e) => onChange("category", e.target.value)}
          placeholder="housing, bills, work..."
          className="w-full rounded-md border px-3 py-2"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Email (optional)</label>
        <input
          type="email"
          value={form.userEmail}
          onChange={(e) => onChange("userEmail", e.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-md border px-3 py-2"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Telegram Chat ID (optional)</label>
        <input
          type="text"
          value={form.telegramChatId}
          onChange={(e) => onChange("telegramChatId", e.target.value)}
          placeholder="123456789 or leave blank"
          className="w-full rounded-md border px-3 py-2"
        />
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={loading}>
          {loading ? "Saving..." : "Save reminder"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setForm({
              date: new Date().toISOString().slice(0, 16),
              description: "",
              category: "",
              userEmail: "",
              telegramChatId: "",
            });
            toast("Form reset");
          }}
        >
          Reset
        </Button>
      </div>
    </form>
  );
}
