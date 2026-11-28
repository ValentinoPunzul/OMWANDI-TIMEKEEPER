'use client';

import { useEffect, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Clock,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Settings,
  Table2,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FullPageSpinner } from '@/components/full-page-spinner';
import { useTimekeeper } from '@/context/timekeeper-context';
import { cn } from '@/lib/utils';
import { VIEW_PATHS, allowedViews, canView, defaultView, viewForPath, type AppView } from '@/lib/permissions';

const NAV: Record<AppView, { label: string; icon: LucideIcon }> = {
  dashboard: { label: 'Dashboard', icon: LayoutDashboard },
  timer: { label: 'Live Timer', icon: Clock },
  projects: { label: 'Projects', icon: FolderKanban },
  team: { label: 'Team', icon: Users },
  timesheets: { label: 'Timesheets', icon: Table2 },
  settings: { label: 'Settings', icon: Settings },
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

/** Auth guard + navigation chrome for every signed-in page. */
export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { currentUser, isLoading, profileError, signOut } = useTimekeeper();

  const view = viewForPath(pathname);
  const isBlocked = !!currentUser && !!view && !canView(currentUser, view);

  useEffect(() => {
    if (isLoading) return;
    if (!currentUser && !profileError) router.replace('/login');
    else if (currentUser && isBlocked) router.replace(VIEW_PATHS[defaultView(currentUser)]);
  }, [currentUser, isLoading, profileError, isBlocked, router]);

  if (profileError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-4">
        <Alert variant="destructive" className="max-w-sm">
          <AlertDescription>{profileError}</AlertDescription>
        </Alert>
        <Button variant="outline" onClick={() => signOut()}>
          Sign out
        </Button>
      </div>
    );
  }
  if (isLoading || !currentUser || isBlocked) return <FullPageSpinner />;

  const views = allowedViews(currentUser);

  return (
    <div className="min-h-screen bg-muted/30 md:grid md:grid-cols-[240px_1fr]">
      <aside className="hidden border-r bg-card md:flex md:flex-col">
        <div className="flex h-16 items-center border-b px-5">
          <Image src="/icons/logo.png" alt="OMWANDI" width={140} height={40} className="h-auto w-32" />
        </div>
        <nav className="flex-1 space-y-1 p-3" aria-label="Main">
          {views.map((v) => {
            const { label, icon: Icon } = NAV[v];
            const active = view === v;
            return (
              <Link
                key={v}
                href={VIEW_PATHS[v]}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t p-3">
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              {initials(currentUser.displayName)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{currentUser.displayName}</p>
              <p className="truncate text-xs text-muted-foreground">{currentUser.role}</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" className="w-full justify-start" onClick={() => signOut()}>
            <LogOut className="mr-2 h-4 w-4" aria-hidden />
            Sign out
          </Button>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col pb-16 md:pb-0">
        <header className="flex h-14 items-center justify-between border-b bg-card px-4 md:hidden">
          <Image src="/icons/logo.png" alt="OMWANDI" width={110} height={32} className="h-auto w-24" />
          <Button variant="ghost" size="icon" onClick={() => signOut()} aria-label="Sign out">
            <LogOut className="h-4 w-4" />
          </Button>
        </header>
        <main className="flex-1 p-4 md:p-8">{children}</main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 flex border-t bg-card md:hidden"
        aria-label="Main"
      >
        {views.map((v) => {
          const { label, icon: Icon } = NAV[v];
          const active = view === v;
          return (
            <Link
              key={v}
              href={VIEW_PATHS[v]}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex flex-1 flex-col items-center gap-1 py-2 text-[11px]',
                active ? 'text-primary' : 'text-muted-foreground',
              )}
            >
              <Icon className="h-5 w-5" aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
