'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AccountCard } from '@/components/settings/account-card';
import { HolidaysCard } from '@/components/settings/holidays-card';
import { TimeRulesForm } from '@/components/settings/time-rules-form';
import { useTimekeeper } from '@/context/timekeeper-context';
import { isAdmin } from '@/lib/permissions';

export default function SettingsPage() {
  const { currentUser } = useTimekeeper();
  if (!currentUser) return null;
  const admin = isAdmin(currentUser);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <Tabs defaultValue="account">
        <TabsList>
          <TabsTrigger value="account">Account</TabsTrigger>
          {admin && <TabsTrigger value="time-rules">Time rules</TabsTrigger>}
          {admin && <TabsTrigger value="holidays">Holidays</TabsTrigger>}
        </TabsList>
        <TabsContent value="account" className="pt-4">
          <AccountCard />
        </TabsContent>
        {admin && (
          <TabsContent value="time-rules" className="pt-4">
            <TimeRulesForm />
          </TabsContent>
        )}
        {admin && (
          <TabsContent value="holidays" className="pt-4">
            <HolidaysCard />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
