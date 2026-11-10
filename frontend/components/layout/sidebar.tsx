"use client";

import Link from "next/link";
import Image from "next/image";
import { Montserrat } from "next/font/google";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  GitPullRequest, 
  Bug, 
  Users, 
  Settings, 
  FolderGit2, 
  Users2, 
  Terminal, 
  Loader2, 
  ChevronDown, 
  LogOut, 
  Plus, 
  Link2, 
  Check,
  PanelLeftClose,
  X
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { useQuery } from "@tanstack/react-query";
import { fetcher, User, Workspace, Organization, OrganizationSwitcherItem } from "@/lib/api-client";
import { useSidebar } from "@/contexts/sidebar-context";

const montserrat = Montserrat({ subsets: ["latin"], weight: ["800"] });

const getPersonalNavigation = (basePath: string) => [
  { name: "Overview", href: `${basePath}`, icon: LayoutDashboard },
  { name: "Personal Repos", href: `${basePath}/repos`, icon: FolderGit2 },
  { name: "AI Playground", href: `${basePath}/ai`, icon: Terminal },
  { name: "Settings", href: `${basePath}/settings`, icon: Settings },
];

const getOrgNavigation = (basePath: string) => [
  { name: "Overview", href: `${basePath}`, icon: LayoutDashboard },
  { name: "Projects", href: `${basePath}/projects`, icon: FolderGit2 },
  { name: "Repositories", href: `${basePath}/repositories`, icon: GitPullRequest },
  { name: "Bug Triage", href: `${basePath}/bugs`, icon: Bug },
  { name: "AI Intelligence", href: `${basePath}/ai`, icon: Terminal },
  { name: "Teams", href: `${basePath}/teams`, icon: Users2 },
  { name: "Members", href: `${basePath}/team`, icon: Users },
  { name: "Settings", href: `${basePath}/settings`, icon: Settings },
];

export function Sidebar({ onClose, workspaceSlug, orgSlug }: { onClose?: () => void, workspaceSlug?: string, orgSlug?: string }) {
  const pathname = usePathname();
  const { isDragging, startDragging, resetWidth, setIsCollapsed } = useSidebar();
  
  // Conditionally use context only if we are inside the provider? 
  // Wait, useOrganization will throw if not in provider? Let's check organization-context.tsx.
  // In organization-context.tsx, if we don't pass a value, useContext returns undefined.
  // Wait, let's just conditionally fetch the member info inside Sidebar if orgSlug is provided, 
  // or maybe use `useOrganization` but we have to handle the undefined case.
  
  const { data: user, isLoading: userLoading } = useQuery<User>({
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

  const activeWorkspace = workspaceSlug ? workspaces?.find(w => w.slug === workspaceSlug) : (!orgSlug ? workspaces?.[0] : undefined);
  const activeOrg = orgSlug ? organizations?.find(o => o.slug === orgSlug) : undefined;
  
  // Directly use the role from the switcher item to avoid fetching all members
  const canManageSettings = activeOrg?.user_role === "OWNER" || activeOrg?.user_role === "ADMIN";
  
  const handleLogout = async () => {
    await fetch('/api/logout', { method: 'POST' }).catch(() => {});
    window.location.href = '/';
  };
  
  let basePath = "/dashboard";
  let navigation = getPersonalNavigation(basePath);
  
  if (activeWorkspace) {
    basePath = `/workspaces/${activeWorkspace.slug}`;
    navigation = getPersonalNavigation(basePath);
  } else if (activeOrg) {
    basePath = `/organizations/${activeOrg.slug}`;
    navigation = getOrgNavigation(basePath);
    if (!canManageSettings) {
      navigation = navigation.filter(n => n.name !== "Settings");
    }
  }

  const isLoadingContext = workspacesLoading || orgsLoading;

  const currentSlug = workspaceSlug || orgSlug || activeWorkspace?.slug || activeOrg?.slug || "dashboard";
  const contextHref = activeOrg 
    ? `/organizations/${activeOrg.slug}` 
    : (activeWorkspace ? `/workspaces/${activeWorkspace.slug}` : "/dashboard");

  return (
    <div className="relative flex h-full w-full flex-col bg-[#0d1117] border-r border-[#30363d] select-none overflow-hidden">
      {/* Brand & Slug Header */}
      <div className="flex items-center justify-between px-3 pt-3.5 pb-2.5">
        <Link 
          href={contextHref} 
          className="flex items-center gap-2.5 group outline-none overflow-hidden min-w-0"
        >
          <Image 
            src="/logo.png" 
            alt="OpenELARA" 
            width={72} 
            height={72} 
            className="w-14 h-14 sm:w-16 sm:h-16 object-contain shrink-0 drop-shadow-xl transition-transform duration-200 group-hover:scale-105" 
            priority 
            unoptimized 
          />
          <div className="flex flex-col min-w-0 justify-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#7d8590] group-hover:text-[#2f81f7] transition-colors pl-1 leading-none mb-1.5">
              {activeOrg ? "Organization" : "Workspace"}
            </span>
            <div className="flex items-center bg-[#161b22] border border-[#30363d] rounded-md px-1.5 py-1 shadow-sm group-hover:border-[#8b949e] transition-all max-w-full">
              <span className="font-mono text-xs sm:text-[13px] font-semibold text-[#e6edf3] group-hover:text-white tracking-tight truncate leading-none">
                {currentSlug}
              </span>
            </div>
          </div>
        </Link>

        {/* Action Controls: Collapse on desktop, Close on mobile */}
        <div className="flex items-center shrink-0 ml-1">
          <button
            type="button"
            onClick={() => setIsCollapsed(true)}
            className="hidden md:flex items-center justify-center w-7 h-7 rounded-md text-[#7d8590] hover:text-[#e6edf3] hover:bg-[#21262d] transition-colors"
            title="Collapse sidebar (Ctrl+B)"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex md:hidden items-center justify-center w-7 h-7 rounded-md text-[#7d8590] hover:text-[#e6edf3] hover:bg-[#21262d] transition-colors"
              title="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <Separator className="bg-[#21262d]" />

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
        {navigation.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          const Icon = item.icon;
          
          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={onClose}
              className={`
                group relative flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-all duration-150
                ${isActive 
                  ? "bg-[#161b22] text-[#e6edf3]" 
                  : "text-[#7d8590] hover:bg-[#161b22]/70 hover:text-[#e6edf3]"
                }
              `}
            >
              {isActive && (
                <div className="absolute left-0 top-1.5 bottom-1.5 w-[3px] bg-[#2f81f7] rounded-r-sm" />
              )}
              <Icon className={`w-4.5 h-4.5 transition-colors ${isActive ? "text-[#2f81f7]" : "text-[#7d8590] group-hover:text-[#e6edf3]"}`} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      <Separator className="bg-[#21262d]" />

      {/* User Profile Footer */}
      <div className="p-3">
        {userLoading ? (
          <div className="flex items-center justify-center p-3">
            <Loader2 className="w-5 h-5 animate-spin text-[#7d8590]" />
          </div>
        ) : (
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center justify-between w-full p-2 hover:bg-[#161b22] rounded-lg transition-colors group outline-none">
              <div className="flex items-center gap-3">
                <Avatar className="w-8 h-8 border border-[#30363d]">
                  <AvatarImage src={user?.avatar_url || ""} alt={user?.full_name || user?.email || "User avatar"} />
                  <AvatarFallback className="bg-[#21262d] text-[#e6edf3] font-medium text-xs">
                    {user?.full_name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || "U"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col items-start text-sm overflow-hidden">
                  <span className="font-semibold text-xs text-[#e6edf3] group-hover:text-white truncate max-w-[120px]">
                    {user?.full_name || user?.email?.split('@')[0] || "User"}
                  </span>
                  <span className="text-[11px] text-[#7d8590] truncate w-full">
                    {user?.email || "Unknown"}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-center w-6 h-6 rounded-md hover:bg-[#21262d] text-[#7d8590] hover:text-[#e6edf3] transition-colors" onClick={(e) => { e.stopPropagation(); window.location.href = "/dashboard/profile"; }}>
                <Settings className="w-4 h-4" />
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56 bg-[#161b22] border-[#30363d] text-[#e6edf3]" align="end" side="top">
              <DropdownMenuItem className="cursor-pointer hover:bg-[#21262d]">
                <Link href="/dashboard/profile">Profile Settings</Link>
              </DropdownMenuItem>
              <DropdownMenuItem className="text-destructive focus:text-destructive focus:bg-destructive/10 cursor-pointer" onClick={handleLogout}>
                <LogOut className="w-4 h-4 mr-2" />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* Invisible Interactive Movable / Resizable Drag Handle */}
      <div
        onMouseDown={startDragging}
        onDoubleClick={resetWidth}
        title="Drag to resize sidebar • Double-click to reset"
        className="hidden md:block absolute -right-1 top-0 bottom-0 w-2.5 cursor-col-resize z-40 bg-transparent"
      />

      {/* Invisible Interactive Movable / Resizable Drag Handle */}
      <div
        onMouseDown={startDragging}
        onDoubleClick={resetWidth}
        title="Drag to resize sidebar • Double-click to reset"
        className="hidden md:block absolute -right-1 top-0 bottom-0 w-2.5 cursor-col-resize z-40 bg-transparent"
      />
    </div>
  );
}
