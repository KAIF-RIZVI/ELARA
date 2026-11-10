import { OrganizationDashboardResponse } from "@/lib/api-client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Shield, Plus, GitMerge, Settings, Users, FolderGit2, GitPullRequest, Calendar, Activity } from "lucide-react";
import Link from "next/link";

interface Props {
  data: OrganizationDashboardResponse;
  slug: string;
}

export function OrganizationHeader({ data, slug }: Props) {
  const formatDate = (dateString?: string | null) => {
    if (!dateString) return null;
    return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const createdDate = formatDate(data.created_at) || 'Unknown';
  const lastActivity = formatDate(data.last_activity_at) || 'No recent activity';

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight text-white mb-2">{data.name}</h1>
      <p className="text-muted-foreground">
        Monitor your organization's projects, repositories, bugs, and team activity.
      </p>
    </div>
  );
}
