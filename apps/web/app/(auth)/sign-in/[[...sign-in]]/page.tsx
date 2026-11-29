import Link from 'next/link';
import { Button } from '@repo/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@repo/ui/card';

export default function SignInPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Sign in to Aion</CardTitle>
        <CardDescription>
          Clerk authentication will be connected here in Milestone 3.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex items-center justify-between gap-3">
        <Button asChild variant="outline">
          <Link href="/">Back home</Link>
        </Button>
        <Button asChild>
          <Link href="/sign-up">Create account</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
