"use client";

import { useWorkspace } from "@/contexts/workspace-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  GitPullRequest, 
  Bug, 
  Wand2, 
  Activity, 
  ChevronRight, 
  Users2 
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { fetcher } from "@/lib/api-client";
import { ActivityTimeline } from "@/components/organizations/dashboard/activity-timeline";
import { WorkspaceQuickActions } from "@/components/workspaces/dashboard/workspace-quick-actions";

export default function WorkspaceDashboardPage() {
  const { workspace, isLoading, error } = useWorkspace();

  const { data: activities } = useQuery<any[]>({
    queryKey: ["workspace-activity", workspace?.id],
    queryFn: () => fetcher(`/api/v1/workspaces/${workspace?.id}/activity`),
    enabled: !!workspace?.id,
  });

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground animate-pulse">Loading workspace...</div>;
  }

  if (error || !workspace) {
    return <div className="p-8 text-center text-red-500">Error loading workspace</div>;
  }

  // GitHub Dark style cards and containers
  const cardClassName = "bg-[#161b22] border border-[#444c56] shadow-sm rounded-lg overflow-hidden";
  const iconContainerClassName = "w-8 h-8 rounded-md bg-[#21262d] border border-[#30363d] flex items-center justify-center";

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-[#e6edf3] mb-2">Overview</h1>
        <p className="text-[#7d8590]">
          Monitor your workspaces, active bugs, and AI remediation rates.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {/* Projects */}
        <Card className={cardClassName}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-[#7d8590]">Projects</CardTitle>
            <div className={iconContainerClassName}>
              <GitPullRequest className="h-4 w-4 text-emerald-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-[#e6edf3] mb-1">{workspace.projects_count}</div>
            <p className="text-xs font-medium text-[#7d8590]">Active projects</p>
          </CardContent>
        </Card>

        {/* Repositories */}
        <Card className={cardClassName}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-[#7d8590]">Repositories</CardTitle>
            <div className={iconContainerClassName}>
              <GitPullRequest className="h-4 w-4 text-[#2f81f7]" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-[#e6edf3] mb-1">{workspace.repositories_count}</div>
            <p className="text-xs font-medium text-[#7d8590]">Connected repos</p>
          </CardContent>
        </Card>

        {/* Team Members */}
        <Card className={cardClassName}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-[#7d8590]">Team Members</CardTitle>
            <div className={iconContainerClassName}>
              <Users2 className="h-4 w-4 text-amber-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-[#e6edf3] mb-1">{workspace.members_count}</div>
            <p className="text-xs font-medium text-[#7d8590]">Active users</p>
          </CardContent>
        </Card>

        {/* AI Credits */}
        <Card className={cardClassName}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-[#7d8590]">AI Credits</CardTitle>
            <div className={iconContainerClassName}>
              <Activity className="h-4 w-4 text-purple-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-[#e6edf3] mb-1">{workspace.ai_credits_remaining.toLocaleString()}</div>
            <p className="text-xs font-medium text-[#7d8590]">Units available</p>
          </CardContent>
        </Card>
      </div>
      
      {/* Bottom Section */}
      <div className="grid gap-6 grid-cols-1 lg:grid-cols-3">
        
        {/* Recent Activity */}
        <div className="col-span-1 lg:col-span-2 min-h-[380px] lg:h-[450px]">
          <ActivityTimeline activities={Array.isArray(activities) ? activities : []} slug={workspace.slug} isWorkspace={true} />
        </div>

        {/* Quick Actions */}
        <div className="col-span-1 min-h-[380px] lg:h-[450px]">
          <WorkspaceQuickActions slug={workspace.slug} workspace={workspace} />
        </div>

      </div>
    </div>
  );
}