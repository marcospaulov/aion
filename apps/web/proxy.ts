import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

const isProtectedRoute = createRouteMatcher([
  '/institutions(.*)',
  '/([^/]+)/(dashboard|members|courses|classes|lessons)(.*)',
]);

function hasConfiguredClerkKeys(): boolean {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim();
  const secretKey = process.env.CLERK_SECRET_KEY?.trim();
  return Boolean(
    publishableKey &&
    secretKey &&
    !publishableKey.endsWith('replace_me') &&
    !secretKey.endsWith('replace_me'),
  );
}

const clerkHandler = clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export default function proxy(
  ...args: Parameters<typeof clerkHandler>
): ReturnType<typeof clerkHandler> | NextResponse {
  if (!hasConfiguredClerkKeys()) {
    return NextResponse.next();
  }

  return clerkHandler(...args);
}

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
    '/__clerk/(.*)',
  ],
};
