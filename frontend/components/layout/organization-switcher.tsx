"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronDown, Plus, Link2, Check, Building2, Loader2, Search } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { User, Workspace, OrganizationSwitcherItem } from "@/lib/api-client";

const Avatar = ({ name, logoUrl }: { name: string; logoUrl?: string | null }) => {
  const initial = name ? name.charAt(0).toUpperCase() : "?";
  
  return (
    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-semibold overflow-hidden relative shadow-sm bg-[#21262d] border border-[#30363d] text-[#e6edf3]">
      {logoUrl ? (
        <img src={logoUrl} alt={name} className="object-cover w-full h-full" />
      ) : (
        <span className="text-[11px] font-bold text-[#e6edf3]">{initial}</span>
      )}
    </div>
  );
};

const SectionHeader = ({ title }: { title: string }) => (
  <div className="flex items-center justify-between px-2 py-1.5">
    <span className="text-[10px] font-bold uppercase tracking-wider text-[#7d8590]">
      {title}
    </span>
  </div>
);

const WorkspaceItem = ({ 
  item, 
  isActive, 
  href, 
  isPersonal 
}: { 
  item: Workspace | OrganizationSwitcherItem; 
  isActive: boolean; 
  href: string;
  isPersonal?: boolean;
}) => {
  const org = item as OrganizationSwitcherItem;
  const hasSecondary = !isPersonal && (org.user_role || org.member_count !== undefined);
  
  return (
    <DropdownMenuItem className="group cursor-pointer outline-none focus:bg-transparent p-0 mb-0.5">
      <Link href={href} className="block w-full">
        <div className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 transition-colors ${isActive ? 'bg-[#21262d] text-[#e6edf3]' : 'hover:bg-[#21262d]/70 text-[#7d8590] hover:text-[#e6edf3]'}`}>
          <div className="flex items-center gap-2.5">
            {!isPersonal && <Avatar name={item.name} logoUrl={org.logo_url} />}
            <div className="flex flex-col items-start leading-tight">
              <div className="flex items-center gap-2">
                <span className={`text-[13px] font-medium tracking-tight ${isActive ? "text-[#e6edf3] font-semibold" : "text-[#e6edf3] group-hover:text-white"}`}>
                  {item.name}
                </span>
                {org.subscription_plan && (
                  <span className="flex h-[14px] items-center rounded bg-[#2f81f7]/20 px-1 text-[8px] font-semibold uppercase tracking-wider text-[#2f81f7] border border-[#2f81f7]/30">
                    {org.subscription_plan}
                  </span>
                )}
              </div>
              {hasSecondary && (
                <span className="text-[10px] text-[#7d8590] font-medium capitalize mt-0.5">
                  {org.user_role ? org.user_role.toLowerCase() : "Member"} • {org.member_count} Member{org.member_count !== 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>
          {isActive && (
            <Check className="h-4 w-4 text-[#2f81f7] shrink-0 ml-2" />
          )}
        </div>
      </Link>
    </DropdownMenuItem>
  );
};

const ActionButton = ({ href, icon: Icon, label }: { href: string; icon: React.ElementType; label: string }) => (
  <DropdownMenuItem className="group cursor-pointer p-0 outline-none focus:bg-transparent">
    <Link href={href} className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-[#21262d]/70 transition-colors">
      <div className="flex h-5 w-5 items-center justify-center">
        <Icon className="h-4 w-4 text-[#7d8590] group-hover:text-[#2f81f7] transition-colors" />
      </div>
      <span className="text-[13px] font-medium tracking-tight text-[#7d8590] group-hover:text-[#e6edf3] transition-colors">
        {label}
      </span>
    </Link>
  </DropdownMenuItem>
);

interface OrganizationSwitcherProps {
  workspaces?: Workspace[];
  organizations?: OrganizationSwitcherItem[];
  activeWorkspace?: Workspace;
  activeOrg?: OrganizationSwitcherItem;
  isLoading?: boolean;
  user?: User;
}

export function OrganizationSwitcher({ 
  workspaces, 
  organizations, 
  activeWorkspace, 
  activeOrg, 
  isLoading,
  user
}: OrganizationSwitcherProps) {
  
  const [searchQuery, setSearchQuery] = useState("");
  const currentEntity = activeOrg || activeWorkspace;
  const isOrgActive = !!activeOrg;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-3 h-[52px]">
        <Loader2 className="h-4 w-4 animate-spin text-zinc-600" />
      </div>
    );
  }

  // Rename personal workspaces if user exists
  const displayWorkspaces = workspaces
    ?.filter(w => !w.organization_id)
    .map(w => ({
      ...w,
      name: user?.full_name || w.name
    })) || [];

  // Sort organizations: Current Org first, then alphabetical
  let sortedOrganizations = [...(organizations || [])];
  if (activeOrg) {
    sortedOrganizations = [
      activeOrg,
      ...sortedOrganizations.filter(o => o.id !== activeOrg.id).sort((a, b) => a.name.localeCompare(b.name))
    ];
  } else {
    sortedOrganizations = sortedOrganizations.sort((a, b) => a.name.localeCompare(b.name));
  }

  // Filter by search
  const filteredOrganizations = sortedOrganizations.filter(org => 
    org.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="group flex w-full items-center justify-between gap-3 rounded-md border border-[#30363d] bg-[#161b22] hover:bg-[#21262d] hover:border-[#8b949e] px-3 py-1.5 transition-all duration-200 outline-none focus:outline-none data-[state=open]:border-[#2f81f7] data-[state=open]:bg-[#21262d] shadow-sm active:scale-[0.98]">
        <div className="flex flex-col items-start overflow-hidden text-left leading-tight pr-1">
          <span className="max-w-[120px] sm:max-w-[180px] truncate text-[13px] font-semibold tracking-tight text-[#e6edf3] group-hover:text-white transition-colors">
            {currentEntity ? (isOrgActive || activeWorkspace?.organization_id ? currentEntity.name : (user?.full_name || currentEntity.name)) : "Select Workspace"}
          </span>
          <span className="max-w-[120px] sm:max-w-[180px] truncate text-[10px] font-medium uppercase tracking-wider text-[#7d8590]">
            {isOrgActive || activeWorkspace?.organization_id ? "Enterprise Org" : "Personal Workspace"}
          </span>
        </div>
        <ChevronDown className="h-4 w-4 text-[#7d8590] group-hover:text-[#e6edf3] transition-transform duration-200 group-data-[state=open]:rotate-180 shrink-0" />
      </DropdownMenuTrigger>

      <DropdownMenuContent 
        align="start" 
        sideOffset={8}
        className="w-[260px] rounded-lg border border-[#30363d] bg-[#161b22] p-1.5 shadow-2xl shadow-black/80"
      >
        <SectionHeader title="Personal Workspace" />
        
        {displayWorkspaces.map((w) => (
          <WorkspaceItem 
            key={w.id} 
            item={w} 
            isActive={activeWorkspace?.id === w.id} 
            href={`/workspaces/${w.slug}`} 
            isPersonal 
          />
        ))}

        <Separator className="my-1.5 bg-[#21262d]" />
        
        <SectionHeader title="Organizations" />
        
        {organizations && organizations.length > 0 && (
          <div className="px-1.5 pb-1.5 pt-0.5">
            <div className="flex items-center px-2.5 py-1.5 bg-[#03060a] rounded-md border border-[#30363d] focus-within:border-[#2f81f7] transition-all">
              <Search className="h-3.5 w-3.5 text-[#7d8590] mr-2 shrink-0" />
              <input 
                type="text" 
                placeholder="Find organization..."
                className="bg-transparent border-none outline-none text-[12px] text-[#e6edf3] placeholder:text-[#7d8590] w-full"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
              />
            </div>
          </div>
        )}

        <div className="mb-0.5 max-h-[200px] overflow-y-auto">
          {organizations?.length === 0 ? (
            <div className="px-3 py-4 text-center text-[12px] font-medium text-[#7d8590]">
              You haven't joined any organizations yet.
            </div>
          ) : filteredOrganizations.length === 0 ? (
            <div className="px-3 py-4 text-center text-[12px] font-medium text-[#7d8590]">
              No results found
            </div>
          ) : (
            filteredOrganizations.map((o) => (
              <WorkspaceItem 
                key={o.id} 
                item={o} 
                isActive={activeOrg?.id === o.id} 
                href={`/organizations/${o.slug}`} 
              />
            ))
          )}
        </div>

        <Separator className="my-1 bg-[#21262d]" />

        <div className="mt-0.5 space-y-0.5">
          <ActionButton href="/organizations/create" icon={Plus} label="Create Organization" />
          <ActionButton href="/organizations/join" icon={Link2} label="Join Organization" />
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
