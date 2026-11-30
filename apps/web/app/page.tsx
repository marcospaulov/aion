import Link from 'next/link';
import { Badge } from '@repo/ui/badge';
import { Button } from '@repo/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@repo/ui/card';

import { BrandLogo } from '../shared/components/brand-logo';

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center px-6 py-16">
      <Card className="w-full max-w-xl">
        <CardHeader className="items-center text-center">
          <BrandLogo size={64} priority className="mb-2" />
          <Badge variant="info" className="mb-2">
            Identity & Tenancy Ready
          </Badge>
          <CardTitle className="text-2xl">Aion Learning Platform</CardTitle>
          <CardDescription>
            Multi-tenant digital learning environment for institution managers,
            teachers, and students.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-center gap-3">
          <Button asChild>
            <Link href="/sign-in">Sign in</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/sign-up">Create account</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/institutions">Open Institutions</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
