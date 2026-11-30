import { SignUp } from '@clerk/nextjs';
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

export default function SignUpPage() {
  if (isClerkConfigured()) {
    return (
      <div className="flex justify-center">
        <Suspense
          fallback={
            <Card className="w-full">
              <CardHeader>
                <CardTitle>Create your Aion account</CardTitle>
                <CardDescription>Loading registration...</CardDescription>
              </CardHeader>
            </Card>
          }
        >
          <SignUp fallbackRedirectUrl="/institutions" />
        </Suspense>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create your Aion account</CardTitle>
        <CardDescription>
          Configure NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY to enable Clerk sign-up.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex items-center justify-between gap-3">
        <Button asChild variant="outline">
          <Link href="/">Back home</Link>
        </Button>
        <Button asChild>
          <Link href="/sign-in">Sign in</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
