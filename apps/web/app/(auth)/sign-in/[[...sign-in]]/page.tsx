import { SignIn } from '@clerk/nextjs';
import { Button } from '@repo/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@repo/ui/card';
import Link from 'next/link';
import { Suspense } from 'react';

import { isClerkConfigured } from '../../../../features/auth/lib/clerk-config';

export default function SignInPage() {
  if (isClerkConfigured()) {
    return (
      <div className="flex justify-center">
        <Suspense
          fallback={
            <Card className="w-full">
              <CardHeader>
                <CardTitle>Sign in to Aion</CardTitle>
                <CardDescription>Loading authentication...</CardDescription>
              </CardHeader>
            </Card>
          }
        >
          <SignIn fallbackRedirectUrl="/institutions" />
        </Suspense>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sign in to Aion</CardTitle>
        <CardDescription>
          Configure NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY to enable Clerk sign-in.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex items-center justify-between gap-3">
        <Button asChild variant="outline">
          <Link href="/">Back home</Link>
        </Button>
        <Button asChild>
          <Link href="/institutions">Continue to Institutions</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
