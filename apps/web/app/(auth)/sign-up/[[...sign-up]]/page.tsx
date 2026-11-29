import Link from 'next/link';
import { Button } from '@repo/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@repo/ui/card';

export default function SignUpPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Create your Aion account</CardTitle>
        <CardDescription>
          Clerk sign-up flow will be connected here in Milestone 3.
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
