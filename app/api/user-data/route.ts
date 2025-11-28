// app/api/user-data/route.ts
import { prisma } from "@/lib/prisma";
import { currentUser } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

function normalizeUserId(raw?: unknown) {
  if (typeof raw !== "string") return undefined;
  // Remove BOM, trim whitespace and newlines
  return raw.replace(/^\uFEFF/, "").trim();
}

async function parseRequestBody(request: NextRequest) {
  // Try parse JSON normally
  try {
    const body = await request.json();

    // Case A: body is { userId: "..." }
    if (body && typeof body === "object") {
      if (body.userId) return { userId: normalizeUserId(body.userId) };
      // Case B: sometimes payload is nested: { body: { userId: "..." } }
      if (body.body && typeof body.body === "object" && body.body.userId) {
        return { userId: normalizeUserId(body.body.userId) };
      }

      // Case C: malformed single-key JSON string (n8n bug) where the key is the JSON
      const keys = Object.keys(body);
      if (keys.length === 1 && typeof keys[0] === "string" && keys[0].trim().startsWith("{")) {
        try {
          const parsed = JSON.parse(keys[0]);
          if (parsed && parsed.userId) return { userId: normalizeUserId(parsed.userId) };
          // if parsed is object, return as-is (but normalized above)
          return parsed;
        } catch {
          // ignore parse error and fallthrough
        }
      }

      // No userId discovered — return original body (consumer will handle)
      return body;
    }

    return body;
  } catch (e) {
    // fallback: try text and parse
    try {
      const text = await request.text();
      if (!text) return {};
      const parsed = JSON.parse(text);
      if (parsed && parsed.body && parsed.body.userId) return { userId: normalizeUserId(parsed.body.userId) };
      if (parsed && parsed.userId) return { userId: normalizeUserId(parsed.userId) };
      return parsed;
    } catch {
      return {};
    }
  }
}

export async function POST(request: NextRequest) {
  console.log("📥 /api/user-data called");

  const internalSecret = request.headers.get("x-internal-secret");
  const isInternalRequest = internalSecret === process.env.N8N_SHARED_SECRET;

  console.log("🔐 Internal request:", isInternalRequest);

  let userId: string | undefined;

  if (isInternalRequest) {
    // parse and normalize
    const body = await parseRequestBody(request);
    console.log("📦 Parsed body (raw):", body);

    // body.userId already normalized in parseRequestBody; but ensure safe fallback
    if (body && typeof body.userId === "string") {
      const rawId = body.userId;
      const normalized = normalizeUserId(rawId);
      console.log("🧾 userId raw:", JSON.stringify(rawId));
      console.log("🧾 userId normalized:", JSON.stringify(normalized));
      userId = normalized;
    }

    if (!userId) {
      console.error("❌ Missing or invalid userId in body");
      return NextResponse.json(
        { error: "Missing userId in request body" },
        { status: 400 }
      );
    }

    console.log("✅ Using userId from body:", userId);
  } else {
    const user = await currentUser();
    if (!user) {
      console.error("❌ No authenticated user");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    userId = user.id;
    console.log("✅ Using userId from Clerk:", userId);
  }

  try {
    console.log("🔍 Fetching data for user:", userId);

    const [userSettings, categories, transactions, monthHistory, yearHistory] =
      await Promise.all([
        prisma.userSettings.findUnique({ where: { userId } }),
        prisma.category.findMany({ where: { userId } }),
        prisma.transaction.findMany({ where: { userId }, take: 50 }), // limit transactions
        prisma.monthHistory.findMany({ where: { userId } }),
        prisma.yearHistory.findMany({ where: { userId } }),
      ]);

    const payload = {
      userId,
      userSettings,
      categories,
      transactions,
      monthHistory,
      yearHistory,
      summary: {
        totalCategories: categories.length,
        totalTransactions: transactions.length,
        currency: userSettings?.currency || "USD",
      },
    };

    console.log("✅ Data fetched successfully");
    console.log("📊 Summary:", payload.summary);

    return NextResponse.json(payload);
  } catch (err: any) {
    console.error("❌ Failed to load user data:", err);
    return NextResponse.json(
      { error: "Internal Server Error", details: err.message },
      { status: 500 }
    );
  }
}
