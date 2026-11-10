"use client";

import React, { createContext, useContext, ReactNode } from 'react';
import { fetcher } from '@/lib/api-client';
import { useQuery, useQueryClient } from '@tanstack/react-query';

export type OrganizationRole = 'OWNER' | 'ADMIN' | 'PROJECT_MANAGER' | 'DEVELOPER' | 'QA_ENGINEER' | 'REPORTER' | 'VIEWER';

export interface OrganizationOverview {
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
  teams_count: number;
}

export interface OrganizationMemberInfo {
  id: string;
  organization_id: string;
  user_id: string;
  role: OrganizationRole;
  full_name: string;
  email: string;
  avatar_url: string | null;
  status: string;
}

interface OrganizationContextType {
  organization: OrganizationOverview | null;
  currentMember: OrganizationMemberInfo | null;
  isLoading: boolean;
  error: string | null;
  refreshOrganization: () => Promise<void>;
}

const OrganizationContext = createContext<OrganizationContextType | undefined>(undefined);

export function OrganizationProvider({ children, slug }: { children: ReactNode, slug: string }) {
  const queryClient = useQueryClient();

  const { data: user, isLoading: userLoading, error: userError } = useQuery<any>({
    queryKey: ["user", "me"],
    queryFn: () => fetcher("/api/v1/users/me"),
    staleTime: 5 * 60 * 1000, // 5 minutes (rarely changes)
  });

  const { data: orgsMe, isLoading: orgsLoading, error: orgsError } = useQuery<any[]>({
    queryKey: ["organizations", "me"],
    queryFn: () => fetcher("/api/v1/organizations/me"),
    staleTime: 5 * 60 * 1000,
  });

  const orgInfo = orgsMe?.find((o: any) => o.slug === slug);

  const { data: orgOverview, isLoading: overviewLoading, error: overviewError } = useQuery<any>({
    queryKey: ["organization", orgInfo?.id],
    queryFn: () => fetcher(`/api/v1/organizations/${orgInfo?.id}`),
    enabled: !!orgInfo?.id,
    staleTime: 60 * 1000, // 1 minute
  });

  const isLoading = userLoading || orgsLoading || (!!orgInfo && overviewLoading);
  
  // Resolve error priority
  const errorObj = userError || orgsError || overviewError;
  const error = errorObj ? (errorObj as any).response?.data?.detail || errorObj.message : (!isLoading && !orgInfo ? 'Organization not found' : null);

  const organization = orgOverview ? {
    ...orgOverview,
    members_count: orgOverview.members_count ?? orgInfo?.member_count ?? 0,
    projects_count: orgOverview.projects_count ?? 0,
    repositories_count: orgOverview.repositories_count ?? 0,
    teams_count: orgOverview.teams_count ?? 0
  } : null;

  // Derive currentMember without an extra network request!
  const currentMember = (user && orgInfo) ? {
    id: "me", // Synthetic ID for current member context
    organization_id: orgInfo.id,
    user_id: user.id,
    role: orgInfo.user_role,
    full_name: user.full_name,
    email: user.email,
    avatar_url: user.avatar_url,
    status: "ACTIVE"
  } as OrganizationMemberInfo : null;

  const refreshOrganization = async () => {
    if (orgInfo?.id) {
      await queryClient.invalidateQueries({ queryKey: ["organization", orgInfo.id] });
    }
  };

  return (
    <OrganizationContext.Provider value={{ organization, currentMember, isLoading, error, refreshOrganization }}>
      {children}
    </OrganizationContext.Provider>
  );
}

export function useOrganization() {
  const context = useContext(OrganizationContext);
  if (context === undefined) {
    throw new Error('useOrganization must be used within an OrganizationProvider');
  }
  return context;
}
