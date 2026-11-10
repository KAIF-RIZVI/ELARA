"use client";

import React, { createContext, useContext, useEffect, ReactNode } from 'react';
import { fetcher } from '@/lib/api-client';
import { useQuery, useQueryClient } from '@tanstack/react-query';

export type MemberRole = 'OWNER' | 'ADMIN' | 'MANAGER' | 'DEVELOPER' | 'SUPPORT' | 'VIEWER';

export interface WorkspaceOverview {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  status: string;
  settings: Record<string, any>;
  members_count: number;
  projects_count: number;
  repositories_count: number;
  ai_credits_remaining: number;
}

export interface WorkspaceMemberInfo {
  id: string;
  workspace_id: string;
  user_id: string;
  role: MemberRole;
  full_name: string;
  email: string;
  avatar_url: string | null;
}

interface WorkspaceContextType {
  workspace: WorkspaceOverview | null;
  currentMember: WorkspaceMemberInfo | null;
  isLoading: boolean;
  error: string | null;
  refreshWorkspace: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(undefined);

export function WorkspaceProvider({ children, slug }: { children: ReactNode, slug: string }) {
  const queryClient = useQueryClient();

  const { data: user, isLoading: userLoading, error: userError } = useQuery<any>({
    queryKey: ["user", "me"],
    queryFn: () => fetcher("/api/v1/users/me"),
    staleTime: 5 * 60 * 1000,
  });

  const { data: workspaces, isLoading: workspacesLoading, error: workspacesError } = useQuery<any[]>({
    queryKey: ["workspaces"],
    queryFn: () => fetcher("/api/v1/workspaces"),
    staleTime: 5 * 60 * 1000,
  });

  const wsInfo = workspaces?.find((w: any) => w.slug === slug);

  // Enforce canonical company workspace routing rule by fetching orgs if needed
  const { data: orgsMe } = useQuery<any[]>({
    queryKey: ["organizations", "me"],
    queryFn: () => fetcher("/api/v1/organizations/me"),
    staleTime: 5 * 60 * 1000,
    enabled: !!wsInfo?.organization_id,
  });

  useEffect(() => {
    if (wsInfo?.organization_id && orgsMe) {
      const parentOrg = orgsMe.find((o: any) => o.id === wsInfo.organization_id);
      if (parentOrg) {
        window.location.href = `/organizations/${parentOrg.slug}`;
      }
    }
  }, [wsInfo?.organization_id, orgsMe]);

  const { data: workspace, isLoading: overviewLoading, error: overviewError } = useQuery<WorkspaceOverview>({
    queryKey: ["workspace", wsInfo?.id],
    queryFn: () => fetcher(`/api/v1/workspaces/${wsInfo?.id}`),
    enabled: !!wsInfo?.id && !wsInfo?.organization_id,
    staleTime: 60 * 1000,
  });

  const { data: membersResponse, isLoading: membersLoading } = useQuery<any[]>({
    queryKey: ["workspace", wsInfo?.id, "members"],
    queryFn: () => fetcher(`/api/v1/workspaces/${wsInfo?.id}/members`),
    enabled: !!wsInfo?.id && !wsInfo?.organization_id,
    staleTime: 60 * 1000,
  });

  const isLoading = userLoading || workspacesLoading || (!!wsInfo && !wsInfo.organization_id && (overviewLoading || membersLoading));
  
  const errorObj = userError || workspacesError || overviewError;
  const error = errorObj ? (errorObj as any).response?.data?.detail || errorObj.message : (!isLoading && !wsInfo ? 'Workspace not found' : null);

  const currentMember = (user && membersResponse) ? (membersResponse.find((m: any) => m.user_id === user.id) || null) : null;

  const refreshWorkspace = async () => {
    if (wsInfo?.id) {
      await queryClient.invalidateQueries({ queryKey: ["workspace", wsInfo.id] });
    }
  };

  return (
    <WorkspaceContext.Provider value={{ workspace: workspace || null, currentMember, isLoading, error, refreshWorkspace }}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (context === undefined) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return context;
}
