// app/api/reminder/create/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

/** Robust parser for many shapes n8n might send. */
async function parseRequestBody(request: Request) {
  try {
    const body = await request.json();
    if (body && typeof body === "object") {
      if (body.body && typeof body.body === "object") {
        return { body: body.body, userId: body.userId ?? body.body.userId };
      }
      if (body.userId) return { body, userId: body.userId };
      return { body };
    }
    return { body };
  } catch {
    try {
      const text = await request.text();
      if (!text) return { body: {} };
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed === "object") {
        if (parsed.body && typeof parsed.body === "object") return { body: parsed.body, userId: parsed.userId ?? parsed.body.userId };
        if (parsed.userId) return { body: parsed, userId: parsed.userId };
        return { body: parsed };
      }
      return { body: {} };
    } catch {
      return { body: {} };
    }
  }
}

const ReminderSchema = z.object({
  id: z.string().uuid().optional(),
  date: z.preprocess((v) => new Date(String(v)), z.date()),
  description: z.string().min(1),
  category: z.string().min(1),
  userEmail: z.string().optional().or(z.literal("")).transform((v) => (v === undefined ? "" : v)),
  telegramChatId: z.string().optional().nullable().transform((v) => (v == null ? "" : v)),
  userId: z.string().optional(),
});

export async function POST(request: Request) {
  console.log("📥 POST /api/reminder/create");

  if (!prisma) {
    console.error("❌ Prisma client is unavailable");
    return NextResponse.json({ error: "Database connection not available" }, { status: 503 });
  }

  const internalSecret = (request.headers.get("x-internal-secret") ?? request.headers.get("x-api-secret")) ?? "";
  const expectedSecret = process.env.N8N_SHARED_SECRET ?? process.env.N8N_API_SECRET ?? "";
  const isInternalRequest = Boolean(internalSecret && expectedSecret && internalSecret === expectedSecret);

  const parsedIncoming = await parseRequestBody(request);
  const incomingBody = parsedIncoming.body ?? {};

  let resolvedUserId: string | undefined = parsedIncoming.userId ?? incomingBody.userId;

  if (!resolvedUserId && !isInternalRequest) {
    try {
      const clerk = await import("@clerk/nextjs/server");
      const user = await clerk.currentUser();
      if (!user) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
      resolvedUserId = user.id;
      console.log("✅ Clerk auth userId:", resolvedUserId);
    } catch (err) {
      console.error("❌ Clerk import/auth error", err);
      return NextResponse.json({ error: "Authentication service error" }, { status: 500 });
    }
  } else if (resolvedUserId) {
    resolvedUserId = String(resolvedUserId).replace(/^\uFEFF/, "").trim();
    console.log("🔐 Internal-provided userId:", resolvedUserId);
  }

  if (!resolvedUserId) {
    console.error("❌ No userId provided and no authenticated user available");
    return NextResponse.json({ error: "Missing userId" }, { status: 400 });
  }

  const safe = ReminderSchema.safeParse(incomingBody);
  if (!safe.success) {
    console.error("❌ Validation failed", safe.error.format());
    return NextResponse.json({ error: "Invalid payload", details: safe.error.flatten() }, { status: 400 });
  }

  try {
    const { id: maybeId, date, description, category, userEmail, telegramChatId } = safe.data;

    // UPDATE
    if (maybeId) {
      const existing = await prisma.reminder.findUnique({ where: { id: maybeId } });
      if (!existing) return NextResponse.json({ error: "Reminder not found" }, { status: 404 });
      if (existing.userId !== resolvedUserId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

      const updated = await prisma.reminder.update({
        where: { id: maybeId },
        data: { date, description, category, userEmail: userEmail ?? "", telegramChatId: telegramChatId ?? "" },
      });
      return NextResponse.json(updated, { status: 200 });
    }

    // CREATE - do NOT pass `id` here; DB should generate it with @default(uuid())
    const reminder = await prisma.reminder.create({
      data: {
        userId: resolvedUserId,
        date,
        description,
        category,
        userEmail: userEmail ?? "",
        telegramChatId: telegramChatId ?? "",
      },
    });

    return NextResponse.json(reminder, { status: 201 });
  } catch (err: any) {
    console.error("❌ Failed to save reminder:", err);
    if (err?.code) console.error("Prisma error code:", err.code);
    if (err?.meta) console.error("Prisma error meta:", err.meta);
    return NextResponse.json({ error: "Failed to store reminder", details: String(err?.message ?? err) }, { status: 500 });
  }
}
