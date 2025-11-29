// app/api/chatbot/route.ts
import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

type Role = "user" | "assistant";
type HistoryItem = { role: Role; text: string };

type RequestBody = {
  message?: string;
  history?: HistoryItem[];
  userId?: string;
};

type UserData = {
  name: string;
  balance: number;
  income: number;
  expenses: number;
  goals: Array<{ target: string; amount: number }>;
};

function parseAmountFromText(text: string | undefined): number | null {
  if (!text) return null;
  const amountRegex = /(?:₹|rs\.?|rupees?|worth|cost|price)\s*[:=]?\s*([\d,]+(?:\.\d+)?)/i;
  const match = text.match(amountRegex);
  if (match && match[1]) {
    const num = Number(match[1].replace(/,/g, ""));
    if (!Number.isNaN(num)) return num;
  }
  return null;
}

function buildSpendingRecommendation(
  amount: number,
  userData: UserData
): string {
  const disposable = Math.max(0, userData.income - userData.expenses);
  const balanceAfterSpend = userData.balance - amount;

  let verdict = "";
  let recommendation = "";

  if (userData.balance >= amount && disposable >= amount * 0.1) {
    verdict = `✓ You can afford this purchase.`;
  } else if (userData.balance >= amount && disposable < amount * 0.1) {
    verdict = `⚠ Balance is sufficient, but it will strain your monthly cash flow.`;
  } else {
    verdict = `✗ Balance is insufficient for this purchase.`;
  }

  if (balanceAfterSpend < 10000) {
    recommendation = `After this purchase, your balance would be ₹${balanceAfterSpend}. I'd suggest keeping at least ₹10,000 as emergency reserves.`;
  } else if (disposable < amount) {
    recommendation = `Your monthly disposable income is ₹${disposable}. Consider spreading this cost over ${Math.ceil(amount / Math.max(disposable, 1))} months.`;
  } else {
    recommendation = `Safe to proceed. You'd still have ₹${balanceAfterSpend} and ₹${disposable} monthly disposable income.`;
  }

  const goalSummary = userData.goals?.length
    ? " Your goals: " + userData.goals.map((g) => `${g.target}: ₹${g.amount}`).join(", ") + "."
    : "";

  return `${verdict} ${recommendation}${goalSummary}`;
}

function buildGoalAdvice(userData: UserData): string {
  if (!userData.goals || userData.goals.length === 0) {
    return "You haven't set financial goals yet. Consider setting goals like Emergency Fund, Savings, Investment, etc.";
  }

  const savingsRate = Math.max(1, userData.income - userData.expenses);

  const adviceLines = userData.goals.map((goal) => {
    const remaining = goal.amount - userData.balance;
    if (remaining <= 0) {
      return `✓ ${goal.target}: Goal achieved! (Target: ₹${goal.amount}, Current: ₹${userData.balance})`;
    } else {
      const monthsNeeded = remaining / savingsRate;
      return `${goal.target}: ₹${remaining} remaining (${monthsNeeded.toFixed(1)} months at current savings rate)`;
    }
  });

  return adviceLines.join("\n");
}

function buildSystemPrompt(userData: UserData): string {
  const disposable = Math.max(0, userData.income - userData.expenses);
  return `You are FinBuddy, a friendly and knowledgeable personal finance assistant.

User Profile:
- Name: ${userData.name}
- Balance: ₹${userData.balance}
- Monthly Income: ₹${userData.income}
- Monthly Expenses: ₹${userData.expenses}
- Disposable Income: ₹${disposable}

${userData.goals && userData.goals.length > 0
    ? `Financial Goals:\n${userData.goals.map((g) => `  - ${g.target}: ₹${g.amount}`).join("\n")}`
    : "No specific goals set yet."
  }

Your role:
1. Provide personalized financial advice based on the user's situation
2. Help evaluate affordability of purchases with their income and balance
3. Suggest spending limits and savings strategies
4. Track progress toward their financial goals
5. Be friendly, practical, and non-judgmental
6. Give short, actionable advice

Always consider their balance, monthly cash flow, and goals when responding.`;
}

function buildGeminiPrompt(systemPrompt: string, history: HistoryItem[], currentMessage: string): string {
  const conversationLines = history.map((h) => `${h.role === "user" ? "User" : "Assistant"}: ${h.text}`).join("\n");
  return `${systemPrompt}

Conversation history:
${conversationLines}

User: ${currentMessage}

Respond as FinBuddy with helpful, friendly financial advice. Be concise (2-3 sentences max).`;
}

async function callGeminiAPI(prompt: string, apiKey: string): Promise<string | null> {
  try {
    const { GoogleGenerativeAI } = await import("@google/generative-ai");
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
    const response = await model.generateContent(prompt);
    const text = response.response.text();
    return text || null;
  } catch (err) {
    console.error("Gemini error:", err);
    return null;
  }
}

// NEW: Direct database fetch instead of calling internal API
async function fetchUserDataFromDB(userId: string): Promise<UserData | null> {
  try {
    console.log("🔍 Fetching user data from database for:", userId);

    // Fetch all user data in parallel
    const [userSettings, transactions, monthHistory] = await Promise.all([
      prisma.userSettings.findUnique({ where: { userId } }),
      prisma.transaction.findMany({ 
        where: { userId },
        orderBy: { date: 'desc' },
        take: 100 
      }),
      prisma.monthHistory.findMany({ 
        where: { userId },
        orderBy: [{ year: 'desc' }, { month: 'desc' }],
        take: 6
      }),
    ]);

    if (!userSettings) {
      console.error("❌ No user settings found for userId:", userId);
      return null;
    }

    // Calculate real balance from transactions
    const balance = transactions.reduce((sum, tx) => {
      if (tx.type === 'income') {
        return sum + tx.amount;
      } else {
        return sum - tx.amount;
      }
    }, 0);

    // Calculate monthly income and expenses from recent month history
    let monthlyIncome = 0;
    let monthlyExpenses = 0;

    if (monthHistory.length > 0) {
      // Use the most recent month's data
      const recentMonth = monthHistory[0];
      monthlyIncome = recentMonth.income;
      monthlyExpenses = recentMonth.expense;
    } else {
      // Fallback: calculate from last 30 days of transactions
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const recentTransactions = transactions.filter(
        tx => new Date(tx.date) >= thirtyDaysAgo
      );

      monthlyIncome = recentTransactions
        .filter(tx => tx.type === 'income')
        .reduce((sum, tx) => sum + tx.amount, 0);

      monthlyExpenses = recentTransactions
        .filter(tx => tx.type === 'expense')
        .reduce((sum, tx) => sum + tx.amount, 0);
    }

    const userData: UserData = {
      name: userId.split('_')[0] || "User", // Extract name from userId or use "User"
      balance: Math.round(balance),
      income: Math.round(monthlyIncome),
      expenses: Math.round(monthlyExpenses),
      goals: [], // You can add goals from userSettings if you have them
    };

    console.log("✅ User data fetched successfully:", {
      userId,
      balance: userData.balance,
      income: userData.income,
      expenses: userData.expenses,
    });

    return userData;
  } catch (err) {
    console.error("❌ Error fetching user data from DB:", err);
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const reqBody = (await request.json()) as RequestBody;
    const userMessage = (reqBody?.message || "").trim();
    const incomingHistory: HistoryItem[] = Array.isArray(reqBody?.history) ? reqBody.history : [];

    if (!userMessage) {
      return NextResponse.json({ reply: "Please send a message.", history: incomingHistory }, { status: 400 });
    }

    // Resolve userId: prefer client-provided, else try Clerk
    let userId = typeof reqBody?.userId === "string" ? reqBody.userId : undefined;
    if (!userId) {
      try {
        const user = await currentUser();
        if (user) userId = user.id;
      } catch (err) {
        console.error("Failed to get current user:", err);
      }
    }

    if (!userId) {
      return NextResponse.json(
        { reply: "Unable to identify user. Please log in.", history: incomingHistory },
        { status: 401 }
      );
    }

    console.log("📨 Processing message for user:", userId);

    // Fetch user data directly from database
    const userData = await fetchUserDataFromDB(userId);

    if (!userData) {
      return NextResponse.json(
        { 
          reply: "Unable to fetch your financial data. Please make sure you have set up your account.", 
          history: incomingHistory 
        },
        { status: 500 }
      );
    }

    // Build conversation history and append user message
    const history: HistoryItem[] = [...incomingHistory];
    history.push({ role: "user", text: userMessage });

    // Check for purchase/affordability queries
    const amount = parseAmountFromText(userMessage);
    const isPurchaseQuery = /buy|purchase|worth|cost|price|afford|spend|₹|rs\.?|rupees?/i.test(userMessage);

    if (amount !== null && isPurchaseQuery) {
      const reply = buildSpendingRecommendation(amount, userData);
      history.push({ role: "assistant", text: reply });
      return NextResponse.json({ reply, history });
    }

    // Check for goal-related queries
    if (/goal|target|save|progress|achieve|milestone/i.test(userMessage)) {
      const reply = buildGoalAdvice(userData);
      history.push({ role: "assistant", text: reply });
      return NextResponse.json({ reply, history });
    }

    // Try Gemini API if key exists (fallback to rule-based)
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      const systemPrompt = buildSystemPrompt(userData);
      const geminiPrompt = buildGeminiPrompt(systemPrompt, history, userMessage);
      const aiResponse = await callGeminiAPI(geminiPrompt, apiKey);
      if (aiResponse) {
        history.push({ role: "assistant", text: aiResponse });
        return NextResponse.json({ reply: aiResponse, history });
      }
    }

    // Fallback reply with REAL data
    const fallbackReply =
      `Hi ${userData.name}! I'm here to help with your finances. You can ask me about:\n` +
      `• Affordability of purchases (e.g., "Can I afford a ₹50,000 laptop?")\n` +
      `• Budget and spending advice\n` +
      `• Progress toward your financial goals\n` +
      `• General financial tips\n\n` +
      `Your current balance: ₹${userData.balance} | Monthly income: ₹${userData.income} | Monthly expenses: ₹${userData.expenses} | Disposable: ₹${Math.max(0, userData.income - userData.expenses)}`;

    history.push({ role: "assistant", text: fallbackReply });
    return NextResponse.json({ reply: fallbackReply, history });
  } catch (err) {
    console.error("❌ Chatbot route error:", err);
    return NextResponse.json({ 
      reply: "An error occurred while processing your request. Please try again.", 
      history: [] 
    }, { status: 500 });
  }
}