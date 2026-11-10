"use client";

import { Menu, Search, ChevronRight } from "lucide-react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import React from "react";
import { useCommandPalette } from "@/contexts/command-palette-context";
import { useQuery } from "@tanstack/react-query";
import { fetcher, User, Workspace, OrganizationSwitcherItem } from "@/lib/api-client";
import { NotificationsDropdown } from "@/components/layout/notifications-dropdown";
import { OrganizationSwitcher } from "@/components/layout/organization-switcher";
import { useSidebar } from "@/contexts/sidebar-context";

export function Header({ onMenuClick }: { onMenuClick?: () => void }) {
  const pathname = usePathname();
  const { toggle } = useCommandPalette();
  const { toggleSidebar, isCollapsed, setIsCollapsed } = useSidebar();
  
  const { data: user } = useQuery<User>({
    queryKey: ["user", "me"],
    queryFn: () => fetcher("/api/v1/users/me"),
    staleTime: 5 * 60 * 1000,
  });

  const { data: workspaces, isLoading: workspacesLoading } = useQuery<Workspace[]>({
    queryKey: ["workspaces"],
    queryFn: () => fetcher("/api/v1/workspaces"),
    staleTime: 5 * 60 * 1000,
  });

  const { data: organizations, isLoading: orgsLoading } = useQuery<OrganizationSwitcherItem[]>({
    queryKey: ["organizations", "me"],
    queryFn: () => fetcher("/api/v1/organizations/me"),
    staleTime: 5 * 60 * 1000,
  });
  
  // Parse path segments and active context
  const segments = pathname.split('/').filter(Boolean);
  const isOrgRoute = segments[0] === 'organizations';
  const isWorkspaceRoute = segments[0] === 'workspaces';
  const currentSlug = (isOrgRoute || isWorkspaceRoute) ? segments[1] : undefined;

  const activeWorkspace = isWorkspaceRoute 
    ? workspaces?.find(w => w.slug === currentSlug) 
    : (!isOrgRoute ? workspaces?.[0] : undefined);
    
  const activeOrg = isOrgRoute 
    ? organizations?.find(o => o.slug === currentSlug) 
    : undefined;

  const subSegments = (isOrgRoute || isWorkspaceRoute) ? segments.slice(2) : segments.slice(1);
  const contextHref = activeOrg 
    ? `/organizations/${activeOrg.slug}` 
    : (activeWorkspace ? `/workspaces/${activeWorkspace.slug}` : "/dashboard");
  
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-x-3 sm:gap-x-4 border-b border-[#30363d] bg-black/95 backdrop-blur-md px-4 shadow-sm sm:px-6 lg:px-8">
      {/* Mobile-only Hamburger Menu */}
      <Button
        variant="ghost"
        size="icon"
        className="-m-1.5 p-1.5 text-[#7d8590] hover:text-[#e6edf3] hover:bg-[#21262d] rounded-md transition-colors shrink-0 md:hidden"
        onClick={onMenuClick || toggleSidebar}
        title="Toggle menu"
      >
        <span className="sr-only">Toggle navigation</span>
        <Menu className="h-5 w-5" aria-hidden="true" />
      </Button>

      {/* Mobile-only Separator */}
      <div className="h-5 w-px bg-[#30363d] shrink-0 md:hidden" aria-hidden="true" />

      {/* Brand Logo - displayed at top-left ONLY when sidebar is off on desktop */}
      {isCollapsed && (
        <>
          <button
            type="button"
            onClick={() => setIsCollapsed(false)}
            className="hidden md:flex items-center group outline-none transition-all duration-200 shrink-0"
            title="Open sidebar (Ctrl+B)"
          >
            <Image
              src="/logo.png"
              alt="OpenELARA"
              width={36}
              height={36}
              className="w-8 h-8 sm:w-9 sm:h-9 object-contain drop-shadow-md transition-transform duration-200 group-hover:scale-105"
              priority
              unoptimized
            />
          </button>
          <div className="hidden md:block h-5 w-px bg-[#30363d] shrink-0" aria-hidden="true" />
        </>
      )}

      <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6">
        <div className="flex flex-1 items-center gap-2">
          {/* Dashboard / Workspace Switcher Dropdown (Replacing static breadcrumb with interactive switcher) */}
          <div className="w-auto min-w-0 max-w-[190px] sm:max-w-[260px]">
            <OrganizationSwitcher 
              workspaces={workspaces} 
              organizations={organizations} 
              activeWorkspace={activeWorkspace} 
              activeOrg={activeOrg} 
              isLoading={workspacesLoading || orgsLoading} 
              user={user}
            />
          </div>

          {/* Sub-Route Breadcrumbs if navigated deeper */}
          {subSegments.length > 0 && (
            <div className="hidden md:flex items-center gap-2 text-sm text-[#7d8590]">
              <ChevronRight className="w-4 h-4 text-[#7d8590] shrink-0" />
              {subSegments.map((seg, idx) => {
                const isLast = idx === subSegments.length - 1;
                const path = `/${segments.slice(0, (isOrgRoute || isWorkspaceRoute ? 2 : 1) + idx + 1).join('/')}`;
                const title = seg.charAt(0).toUpperCase() + seg.slice(1).replace(/-/g, ' ');
                
                return (
                  <React.Fragment key={path}>
                    {isLast ? (
                      <span className="font-medium text-[#e6edf3]">{title}</span>
                    ) : (
                      <Link href={path} className="text-[#7d8590] hover:text-[#e6edf3] transition-colors">
                        {title}
                      </Link>
                    )}
                    {!isLast && <ChevronRight className="w-4 h-4 text-[#7d8590] shrink-0" />}
                  </React.Fragment>
                );
              })}
            </div>
          )}
        </div>
        
        <div className="flex items-center gap-x-3 lg:gap-x-4">
          {/* Global Search (Command Palette Trigger) */}
          <Button 
            variant="outline" 
            onClick={toggle} 
            className="hidden lg:flex w-64 xl:w-80 justify-start rounded-md bg-[#161b22] border-[#30363d] text-[#7d8590] hover:text-[#e6edf3] hover:bg-[#21262d] hover:border-[#8b949e] transition-all shadow-sm h-8 px-3"
          >
            <span className="flex items-center text-[13px] font-normal">
              <Search className="w-4 h-4 mr-2.5 text-[#7d8590]" />
              Type
              <kbd className="mx-1.5 flex h-5 items-center justify-center rounded border border-[#30363d] bg-[#21262d] px-1.5 font-sans text-[11px] font-medium text-[#7d8590]">
                /
              </kbd>
              to search
            </span>
          </Button>

          <Button variant="ghost" size="icon" onClick={toggle} className="text-[#7d8590] hover:text-[#e6edf3] hover:bg-[#21262d] lg:hidden h-8 w-8">
            <Search className="w-4 h-4" />
          </Button>

          {/* GitHub-style Quick Actions */}
          <div className="hidden sm:flex items-center gap-1.5 border-l border-[#30363d] pl-4 ml-2">
            <NotificationsDropdown />
          </div>
        </div>
      </div>
    </header>
  );
}
