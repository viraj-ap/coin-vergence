"use client";

import { useState } from "react";

export function TriggerWorkflowButton() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleTrigger = async () => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/n8n-auth", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        // IMPORTANT: include cookies so server can read Clerk session
        credentials: "include", // use 'same-origin' if you prefer
        body: JSON.stringify({
          action: "analyze_finances",
          question: "How am I doing this month?",
        }),
      });

      // helpful debug logging
      console.log("/api/n8n-auth status:", response.status);

      if (response.status === 401) {
        // not authenticated — redirect to sign-in (optional)
        // this preserves current URL in redirect param so user returns after sign-in
        window.location.href = `/sign-in?redirect_url=${encodeURIComponent(
          window.location.href
        )}`;
        return;
      }

      // try parse JSON (most likely)
      const contentType = response.headers.get("content-type") || "";
      let data: any;
      if (contentType.includes("application/json")) {
        data = await response.json();
      } else {
        data = await response.text();
      }

      if (!response.ok) {
        // show server-side error
        const msg = typeof data === "string" ? data : JSON.stringify(data);
        setError(`Server returned ${response.status}: ${msg}`);
        console.error("n8n-auth error response:", data);
      } else {
        setResult(data);
        console.log("Workflow triggered successfully:", data);
      }
    } catch (err: any) {
      console.error("Fetch error:", err);
      setError(err?.message ?? String(err));
    } finally {
      setLoading(false);
      
    }
  };

  return (
    <div>
      <button
        onClick={handleTrigger}
        disabled={loading}
        className="px-4 py-2 bg-blue-500 text-white rounded"
      >
        {loading ? "Processing..." : "Trigger AI Analysis"}
      </button>

      {error && (
        <div className="mt-4 p-3 bg-red-100 text-red-800 rounded">
          <strong>Error:</strong> {error}
        </div>
      )}

      {result && (
        <pre className="mt-4 p-4 bg-gray-100 rounded max-h-80 overflow-auto">
          {JSON.stringify(result, null, 2)}
        </pre>
      )}
    </div>
  );
}
