'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FullPageSpinner } from '@/components/full-page-spinner';
import { useTimekeeper } from '@/context/timekeeper-context';
import { VIEW_PATHS, defaultView } from '@/lib/permissions';

export default function LoginPage() {
  const router = useRouter();
  const { currentUser, isLoading, signIn } = useTimekeeper();
  const [employeeNumber, setEmployeeNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (currentUser) router.replace(VIEW_PATHS[defaultView(currentUser)]);
  }, [currentUser, router]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!employeeNumber.trim() || !password) {
      setError('Enter your employee number and password.');
      return;
    }
    setIsSubmitting(true);
    try {
      await signIn(employeeNumber, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
      setIsSubmitting(false);
    }
  }

  if (currentUser || (isLoading && !isSubmitting)) return <FullPageSpinner />;

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center text-center">
          <Image src="/icons/logo.png" alt="OMWANDI" width={180} height={60} priority className="mb-2 h-auto w-44" />
          <CardTitle>Timekeeper</CardTitle>
          <CardDescription>Sign in with your OMWANDI employee number.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="employeeNumber">Employee number</Label>
              <Input
                id="employeeNumber"
                autoComplete="username"
                autoCapitalize="characters"
                value={employeeNumber}
                onChange={(e) => setEmployeeNumber(e.target.value)}
                disabled={isSubmitting}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isSubmitting}
              />
            </div>
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
              Sign in
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
