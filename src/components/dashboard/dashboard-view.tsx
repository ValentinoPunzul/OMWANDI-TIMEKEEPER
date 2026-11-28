'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ActiveConnections } from '@/components/dashboard/active-connections';
import { ClockCard } from '@/components/dashboard/clock-card';
import { DayReport } from '@/components/dashboard/day-report';

export function DashboardView() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <ClockCard />
      <Tabs defaultValue="active">
        <TabsList>
          <TabsTrigger value="active">Active connections</TabsTrigger>
          <TabsTrigger value="day">Daily hours</TabsTrigger>
        </TabsList>
        <TabsContent value="active" className="pt-2">
          <ActiveConnections />
        </TabsContent>
        <TabsContent value="day" className="pt-2">
          <DayReport />
        </TabsContent>
      </Tabs>
    </div>
  );
}
