import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

/** Temporary page body until the feature lands in a later phase. */
export function PagePlaceholder({ title, phase }: { title: string; phase: string }) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Coming in {phase}</CardTitle>
          <CardDescription>This screen is part of the rebuild and is not built yet.</CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
