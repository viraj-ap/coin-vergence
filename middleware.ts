// import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// const isPublicRoute = createRouteMatcher(["/sign-in(.*)", "/sign-up(.*)", "/"]);

// export default clerkMiddleware(async (auth, request) => {
//   if (!isPublicRoute(request)) {
//     await auth.protect();
//   }
// });

// export const config = {
//   matcher: ["/((?!.*\\..*|_next).*)", "/", "/(api|trpc)(.*)"],
// };

// middleware.ts
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isPublicRoute = createRouteMatcher(["/sign-in(.*)", "/sign-up(.*)", "/"]);

// helper to check internal secret header
function hasValidInternalSecret(request: Request) {
  try {
    const secret = request.headers.get("x-internal-secret") ?? "";
    // compare to env (boolean safe-check) - exact match required
    return secret && secret === process.env.N8N_SHARED_SECRET;
  } catch {
    return false;
  }
}

export default clerkMiddleware(async (auth, request) => {
  const pathname = new URL(request.url).pathname;

  // allow the explicitly public UI routes without auth
  if (isPublicRoute(request)) {
    return;
  }

  // If it's an API route, allow access when x-internal-secret matches,
  // otherwise require user authentication as before.
  if (pathname.startsWith("/api/")) {
    if (hasValidInternalSecret(request)) {
      // allow request to proceed without session
      return;
    }
    // otherwise require the user to be authenticated
    await auth.protect();
    return;
  }

  // For all other (non-public, non-api) routes, require auth
  await auth.protect();
});

// keep your matcher (no change required) — middleware will run for pages + API
export const config = {
  matcher: ["/((?!.*\\..*|_next).*)", "/", "/(api|trpc)(.*)"],
};
