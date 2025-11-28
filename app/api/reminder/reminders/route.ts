// app/api/reminder/reminders/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/** Helpers */
function getSecretFromEnv() {
  return process.env.N8N_API_SECRET ?? process.env.N8N_SHARED_SECRET ?? "";
}
function getHeaderSecret(request: Request) {
  return (request.headers.get("x-api-secret") ?? "") || (request.headers.get("x-internal-secret") ?? "");
}

async function handleList(where: any) {
  const reminders = await prisma.reminder.findMany({
    where: Object.keys(where).length > 0 ? where : undefined,
    orderBy: { date: "asc" },
  });

  return {
    total: reminders.length,
    reminders: reminders.map((reminder) => ({
      id: reminder.id,
      userId: (reminder as any).userId ?? null,
      date: reminder.date,
      description: reminder.description,
      category: reminder.category,
      userEmail: reminder.userEmail ?? "",
      telegramChatId: reminder.telegramChatId ?? "",
      scheduledFor: new Date(reminder.date).toISOString(),
      isPast: new Date(reminder.date) < new Date(),
      daysFromNow: Math.ceil((new Date(reminder.date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
      createdAt: reminder.createdAt,
      updatedAt: reminder.updatedAt,
    })),
    timestamp: new Date().toISOString(),
  };
}

/**
 * GET /api/reminder/reminders
 */
export async function GET(request: NextRequest) {
  console.log("📥 GET /api/reminder/reminders called");

  const headerSecret = getHeaderSecret(request);
  const validSecret = getSecretFromEnv();

  if (!validSecret) {
    console.error("❌ N8N_API_SECRET / N8N_SHARED_SECRET not configured in environment");
    return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
  }

  if (!headerSecret || headerSecret !== validSecret) {
    console.error("❌ Invalid or missing API secret");
    return NextResponse.json({ error: "Unauthorized - Invalid API secret" }, { status: 401 });
  }

  try {
    const url = new URL(request.url);
    const fromDate = url.searchParams.get("fromDate");
    const toDate = url.searchParams.get("toDate");
    const category = url.searchParams.get("category");
    const userId = url.searchParams.get("userId");
    const id = url.searchParams.get("id");

    const where: any = {};

    if (fromDate) where.date = { ...where.date, gte: new Date(fromDate) };
    if (toDate) where.date = { ...where.date, lte: new Date(toDate) };
    if (category) where.category = category;
    if (userId) where.userId = userId;
    if (id) where.id = id;

    console.log("🔍 Fetching reminders with filters:", where);

    const payload = await handleList(where);
    (payload as any).filters = { fromDate: fromDate || null, toDate: toDate || null, category: category || null, userId: userId || null, id: id || null };

    console.log("✅ Fetched", payload.total, "reminders");
    return NextResponse.json(payload);
  } catch (err: any) {
    console.error("❌ Failed to fetch reminders:", err);
    return NextResponse.json({ error: "Failed to fetch reminders", details: String(err?.message ?? err) }, { status: 500 });
  }
}

/**
 * POST /api/reminder/reminders (filters in body)
 */
export async function POST(request: NextRequest) {
  console.log("📥 POST /api/reminder/reminders called");

  const headerSecret = getHeaderSecret(request);
  const validSecret = getSecretFromEnv();

  if (!validSecret) {
    console.error("❌ N8N_API_SECRET / N8N_SHARED_SECRET not configured in environment");
    return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
  }

  if (!headerSecret || headerSecret !== validSecret) {
    console.error("❌ Invalid or missing API secret");
    return NextResponse.json({ error: "Unauthorized - Invalid API secret" }, { status: 401 });
  }

  try {
    let filters: any = {};
    try {
      const body = await request.json();
      filters = body.filters ?? body ?? {};
    } catch {
      filters = {};
    }

    const where: any = {};
    if (filters.fromDate) where.date = { ...where.date, gte: new Date(filters.fromDate) };
    if (filters.toDate) where.date = { ...where.date, lte: new Date(filters.toDate) };
    if (filters.category) where.category = filters.category;
    if (filters.userId) where.userId = filters.userId;
    if (filters.id) where.id = filters.id;

    console.log("🔍 Fetching reminders with filters:", where);

    const payload = await handleList(where);
    (payload as any).filters = filters;

    console.log("✅ Fetched", payload.total, "reminders");
    return NextResponse.json(payload);
  } catch (err: any) {
    console.error("❌ Failed to fetch reminders:", err);
    return NextResponse.json({ error: "Failed to fetch reminders", details: String(err?.message ?? err) }, { status: 500 });
  }
}
