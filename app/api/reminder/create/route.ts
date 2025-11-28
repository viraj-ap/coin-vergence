// app/api/reminder/create/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

async function parseRequestBody(request: Request) {
  try {
    const body = await request.json();
    if (body && typeof body === "object") {
      if (body.userId) return { userId: String(body.userId), body };
      if (body.body && typeof body.body === "object" && body.body.userId) {
        return { userId: String(body.body.userId), body: body.body };
      }
      const keys = Object.keys(body);
      if (
        keys.length === 1 &&
        typeof keys[0] === "string" &&
        keys[0].trim().startsWith("{")
      ) {
        try {
          const parsed = JSON.parse(keys[0]);
          return {
            userId: parsed.userId ? String(parsed.userId) : undefined,
            body: parsed,
          };
        } catch {
          /* ignore */
        }
      }
      return { body };
    }
    return { body };
  } catch {
    try {
      const text = await request.text();
      if (!text) return { body: {} };
      const parsed = JSON.parse(text);
      if (parsed && parsed.body && parsed.body.userId)
        return { userId: String(parsed.body.userId), body: parsed.body };
      if (parsed && parsed.userId)
        return { userId: String(parsed.userId), body: parsed };
      return { body: parsed };
    } catch {
      return { body: {} };
    }
  }
}

const ReminderSchema = z.object({
  date: z.preprocess((v) => new Date(String(v)), z.date()),
  description: z.string().min(1, "Description is required"),
  category: z.string().min(1, "Category is required"),
  userEmail: z.string().email().optional().or(z.literal("")),
  telegramChatId: z.string().optional().nullable(),
});

export async function POST(request: Request) {
  console.log("📥 POST /api/reminder/create");

  // Verify Prisma is available
  if (!prisma) {
    console.error("❌ Prisma client is undefined");
    return NextResponse.json(
      { error: "Database connection not available" },
      { status: 503 }
    );
  }

  const internalSecret = request.headers.get("x-internal-secret");
  const isInternalRequest = internalSecret === process.env.N8N_SHARED_SECRET;

  let userId: string | undefined;
  const parsedIncoming = await parseRequestBody(request);
  const incomingBody = parsedIncoming.body ?? {};

  if (isInternalRequest && parsedIncoming.userId) {
    userId = parsedIncoming.userId.replace(/^\uFEFF/, "").trim();
    console.log("🔐 Internal request. userId:", userId);
  }

  if (!userId) {
    try {
      const clerk = await import("@clerk/nextjs/server");
      const user = await clerk.currentUser();
      if (!user) {
        return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
      }
      userId = user.id;
      console.log("✅ Clerk auth userId:", userId);
    } catch (err) {
      console.error("❌ Clerk import/auth error", err);
      return NextResponse.json(
        { error: "Authentication service error" },
        { status: 500 }
      );
    }
  }

  const payloadCandidate =
    incomingBody?.body && typeof incomingBody.body === "object"
      ? incomingBody.body
      : incomingBody;

  const safe = ReminderSchema.safeParse(payloadCandidate);
  if (!safe.success) {
    console.error("❌ Validation failed", safe.error.format());
    return NextResponse.json(
      { error: "Invalid payload", details: safe.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const { date, description, category, userEmail, telegramChatId } = safe.data;

    // Check if reminder exists
    const existingReminder = await prisma.reminder.findUnique({
      where: { userId },
    });

    let reminder;
    if (existingReminder) {
      // Update existing reminder
      reminder = await prisma.reminder.update({
        where: { userId },
        data: {
          date,
          description,
          category,
          userEmail: userEmail || "",
          telegramChatId: telegramChatId || "",
        },
      });
      console.log("✅ Reminder updated for user:", userId);
    } else {
      // Create new reminder
      reminder = await prisma.reminder.create({
        data: {
          userId,
          date,
          description,
          category,
          userEmail: userEmail || "",
          telegramChatId: telegramChatId || "",
        },
      });
      console.log("✅ Reminder created for user:", userId);
    }

    return NextResponse.json(reminder, { status: existingReminder ? 200 : 201 });
  } catch (err: any) {
    console.error("❌ Failed to save reminder:", err);
    
    // More detailed error logging
    if (err.code) {
      console.error("Prisma error code:", err.code);
    }
    if (err.meta) {
      console.error("Prisma error meta:", err.meta);
    }
    
    return NextResponse.json(
      {
        error: "Failed to store reminder",
        details: String(err?.message ?? err),
      },
      { status: 500 }
    );
  }
}