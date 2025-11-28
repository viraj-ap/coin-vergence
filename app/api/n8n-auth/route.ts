// app/api/n8n-auth/route.ts
import { currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const user = await currentUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));

    const n8nWebhookUrl =
      process.env.N8N_WEBHOOK_URL || "http://localhost:5678/webhook-test/reminder";

    const payload = {
      userId: user.id,
      userEmail: user.emailAddresses?.[0]?.emailAddress,
      userName: user.fullName || user.firstName || "User",
      action: body.action || "analyze_finances",
      question: body.question || "How am I doing this month?",
      timestamp: new Date().toISOString(),
      ...body,
    };

    console.log("🔵 Triggering n8n workflow...");
    console.log("🔵 URL:", n8nWebhookUrl);
    console.log("🔵 Payload:", payload);

    const response = await fetch(n8nWebhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    console.log("🔵 n8n Status:", response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error("🔴 n8n error:", errorText);
      return NextResponse.json(
        {
          error: `n8n returned ${response.status}`,
          details: errorText,
        },
        { status: 500 }
      );
    }

    // Parse response
    const contentType = response.headers.get("content-type");
    let data;

    if (contentType?.includes("application/json")) {
      data = await response.json();
      console.log("✅ n8n returned JSON:", data);
    } else {
      data = await response.text();
      console.log("✅ n8n returned text:", data);
    }

    return NextResponse.json({
      success: true,
      data,
      userId: user.id,
      message: data
        ? "Workflow completed successfully"
        : "Workflow triggered (processing in background)",
    });
  } catch (error: any) {
    console.error("🔴 Error:", error);
    return NextResponse.json(
      {
        error: "Failed to trigger workflow",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
