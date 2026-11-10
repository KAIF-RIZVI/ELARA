"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchOrganizationDashboard } from "@/lib/api-client";
import { useOrganization } from "@/contexts/organization-context";
import { Loader2, AlertCircle } from "lucide-react";
import { OrganizationHeader } from "@/components/organizations/dashboard/organization-header";
import { StatisticsGrid } from "@/components/organizations/dashboard/statistics-grid";
import { ActivityTimeline } from "@/components/organizations/dashboard/activity-timeline";
import { QuickActions } from "@/components/organizations/dashboard/quick-actions";
import { SystemStatusWidget } from "@/components/organizations/dashboard/system-status-widget";

export default function OrganizationDashboardPage() {
  const { organization, error: contextError, isLoading: contextLoading } = useOrganization();
  const slug = organization?.slug || "";

  const { data, isLoading, error } = useQuery({
    queryKey: ["organization-dashboard", organization?.id],
    queryFn: () => fetchOrganizationDashboard(organization?.id as string),
    enabled: !!organization?.id,
    staleTime: 60 * 1000, // 1 minute
  });

  if (contextError || error) {
    return (
      <div className="p-12 flex flex-col items-center justify-center space-y-4">
        <div className="p-4 bg-red-500/10 rounded-full">
          <AlertCircle className="w-8 h-8 text-red-500" />
        </div>
        <h2 className="text-xl font-medium text-white">Dashboard Unavailable</h2>
        <p className="text-zinc-400 max-w-md text-center">{contextError || (error as Error).message}</p>
      </div>
    );
  }

  if (contextLoading || isLoading || !data) {
    return (
      <div className="p-8 max-w-[1600px] mx-auto space-y-6">
        <div className="h-32 bg-zinc-900/50 rounded-xl animate-pulse" />
        <div className="h-24 bg-zinc-900/50 rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="h-96 bg-zinc-900/50 rounded-xl animate-pulse lg:col-span-2" />
          <div className="h-96 bg-zinc-900/50 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-[1600px] mx-auto space-y-6 animate-in fade-in duration-500">
      <OrganizationHeader data={data} slug={slug} />
      
      <StatisticsGrid stats={data.statistics} />

      {/* Main Grid Layout */}
      <div className="grid gap-6 grid-cols-1 lg:grid-cols-3">
        
        {/* Left Column: Recent Activity */}
        <div className="col-span-1 h-[450px]">
          <ActivityTimeline activities={data.recent_activity} slug={slug} />
        </div>

        {/* Middle Column: System Status */}
        <div className="col-span-1 h-[450px]">
           <SystemStatusWidget />
        </div>

        {/* Right Column: Quick Actions */}
        <div className="col-span-1 h-[450px]">
          <QuickActions slug={slug} stats={data.statistics} />
        </div>

      </div>
    </div>
  );
}
