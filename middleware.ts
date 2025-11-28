// middleware.ts
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isPublicRoute = createRouteMatcher(["/sign-in(.*)", "/sign-up(.*)", "/"]);

// Helper: check either header name and either env var for compatibility
function hasValidInternalSecret(request: Request) {
  try {
    const headerA = request.headers.get("x-internal-secret") ?? "";
    const headerB = request.headers.get("x-api-secret") ?? "";

    const secretA = process.env.N8N_SHARED_SECRET ?? "";
    const secretB = process.env.N8N_API_SECRET ?? "";

    // Accept if either header equals either secret (exact match)
    if ((headerA && (headerA === secretA || headerA === secretB)) ||
        (headerB && (headerB === secretA || headerB === secretB))) {
      return true;
    }
    return false;
  } catch (err) {
    // in edge runtime, keep safe
    return false;
  }
}

export default clerkMiddleware(async (auth, request) => {
  const pathname = new URL(request.url).pathname;

  // Allow public UI routes
  if (isPublicRoute(request)) {
    return NextResponse.next();
  }

  // API routes: allow if internal secret matches; otherwise require auth
  if (pathname.startsWith("/api/")) {
    if (hasValidInternalSecret(request)) {
      // allowed: n8n or other internal service
      return NextResponse.next();
    }
    // require clerk session
    await auth.protect();
    return NextResponse.next();
  }

  // For all other (non-public, non-api) routes, require auth
  await auth.protect();
  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!.*\\..*|_next).*)", "/", "/(api|trpc)(.*)"],
};
