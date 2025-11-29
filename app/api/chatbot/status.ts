import { NextResponse } from "next/server";

// Return API key and SDK availability status
export async function GET() {
  try {
    const keyPresent = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.length > 0);

    // Check if Gemini SDK is installed
    let sdkInstalled = false;
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const r = require.resolve("@google/generative-ai");
      if (r) sdkInstalled = true;
    } catch (e) {
      sdkInstalled = false;
    }

    return NextResponse.json({ live: keyPresent && sdkInstalled, keyPresent, sdkInstalled });
  } catch (err) {
    return NextResponse.json({ live: false, keyPresent: false, sdkInstalled: false });
  }
}
