"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner"; // Toaster already mounted in layout

type FormState = {
  date: string; // value for <input type="datetime-local"> e.g. "2025-11-29T14:30"
  description: string;
  category: string;
  userEmail: string; // keep as non-optional for controlled input
  telegramChatId: string;
};

function localDatetimeLocalNow(): string {
  // produce local datetime-local value (YYYY-MM-DDTHH:mm) from current local time
  const d = new Date();
  // shift to ISO-like local by subtracting timezone offset
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export default function ReminderForm() {
  const [form, setForm] = useState<FormState>({
    date: localDatetimeLocalNow(),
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
      // The datetime-local value is local time (no timezone). Create an ISO string representing
      // that same local time in UTC-aware format by constructing a Date from the local string.
      // new Date("YYYY-MM-DDTHH:mm") is interpreted as local time in most browsers, so this
      // will create a Date at the correct instant.
      const isoDate = new Date(form.date).toISOString();

      const payload = {
        ...form,
        date: isoDate,
      };

      const res = await fetch("/api/reminder/create", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        // include cookies for Clerk auth if server expects them
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        // try to parse JSON error body safely
        let errBody: any = null;
        try {
          errBody = await res.json();
        } catch {
          // ignore parse error
        }
        console.error("create reminder error", errBody);
        toast.error(errBody?.error ?? "Failed to save reminder");
      } else {
        // successful save
        toast.success("Reminder saved ✅");

        // optionally reset the form to defaults (keeps date defaulted to now)
        setForm({
          date: localDatetimeLocalNow(),
          description: "",
          category: "",
          userEmail: "",
          telegramChatId: "",
        });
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
        <label htmlFor="reminder-date" className="block text-sm font-medium mb-1">
          Date & time
        </label>
        <input
          id="reminder-date"
          required
          type="datetime-local"
          value={form.date}
          onChange={(e) => onChange("date", e.target.value)}
          className="w-full rounded-md border px-3 py-2"
        />
      </div>

      <div>
        <label htmlFor="reminder-desc" className="block text-sm font-medium mb-1">
          Description
        </label>
        <input
          id="reminder-desc"
          required
          type="text"
          value={form.description}
          onChange={(e) => onChange("description", e.target.value)}
          placeholder="Pay rent, Meeting, ..."
          className="w-full rounded-md border px-3 py-2"
        />
      </div>

      <div>
        <label htmlFor="reminder-category" className="block text-sm font-medium mb-1">
          Category
        </label>
        <input
          id="reminder-category"
          required
          type="text"
          value={form.category}
          onChange={(e) => onChange("category", e.target.value)}
          placeholder="housing, bills, work..."
          className="w-full rounded-md border px-3 py-2"
        />
      </div>

      <div>
        <label htmlFor="reminder-email" className="block text-sm font-medium mb-1">
          Email (optional)
        </label>
        <input
          id="reminder-email"
          type="email"
          value={form.userEmail}
          onChange={(e) => onChange("userEmail", e.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-md border px-3 py-2"
        />
      </div>

      <div>
        <label htmlFor="reminder-telegram" className="block text-sm font-medium mb-1">
          Telegram Chat ID (optional)
        </label>
        <input
          id="reminder-telegram"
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
              date: localDatetimeLocalNow(),
              description: "",
              category: "",
              userEmail: "",
              telegramChatId: "",
            });
            toast("Form reset");
          }}
          disabled={loading}
        >
          Reset
        </Button>
      </div>
    </form>
  );
}
