"use client";

import * as React from "react";
import { Command } from "cmdk";
import { useRouter } from "next/navigation";
import { Search, Loader2, Building2, FolderGit2, GitMerge, Bug, Users, Settings, Plus, LogOut, User as UserIcon, CreditCard, Link as LinkIcon, UserPlus } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useCommandPalette } from "@/contexts/command-palette-context";
import { searchGlobal, SearchCategory, SearchResultItem } from "@/lib/api-client";
import { useDebounce } from "@/lib/hooks/use-debounce";

export function CommandPalette() {
  const { isOpen, setIsOpen } = useCommandPalette();
  const router = useRouter();
  
  const [inputValue, setInputValue] = React.useState("");
  const debouncedSearch = useDebounce(inputValue, 250);

  const quickActions = React.useMemo(() => [
    { id: "create-org", label: "Create Organization", icon: Plus, action: () => router.push("/organizations/create") },
    { id: "join-org", label: "Join Organization", icon: Users, action: () => router.push("/organizations/join") },
    { id: "create-project", label: "Create Project", icon: FolderGit2, action: () => router.push("/settings") },
    { id: "connect-repo", label: "Connect Repository", icon: LinkIcon, action: () => router.push("/settings") },
    { id: "invite-member", label: "Invite Member", icon: UserPlus, action: () => router.push("/settings") },
    { id: "org-settings", label: "Organization Settings", icon: Settings, action: () => router.push("/settings") },
    { id: "personal-settings", label: "Personal Settings", icon: UserIcon, action: () => router.push("/settings") },
    { id: "profile", label: "Profile", icon: UserIcon, action: () => router.push("/settings") },
    { id: "billing", label: "Billing", icon: CreditCard, action: () => router.push("/settings") },
    { id: "logout", label: "Logout", icon: LogOut, textClass: "text-red-400", action: () => {
        fetch('/api/v1/auth/logout', { method: 'POST', credentials: 'include' })
          .then(() => window.location.href = '/')
          .catch(() => window.location.href = '/');
      } 
    },
  ], [router]);

  const filteredQuickActions = React.useMemo(() => {
    if (!inputValue) return quickActions;
    const lower = inputValue.toLowerCase();
    return quickActions.filter((a) => a.label.toLowerCase().includes(lower));
  }, [quickActions, inputValue]);

  const { data: searchResults, isLoading } = useQuery({
    queryKey: ["global-search", debouncedSearch],
    queryFn: () => searchGlobal(debouncedSearch),
    enabled: isOpen && debouncedSearch.length > 0,
  });

  const runCommand = React.useCallback((command: () => void) => {
    setIsOpen(false);
    command();
  }, [setIsOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm transition-all" onClick={() => setIsOpen(false)}>
      <div className="fixed left-1/2 top-[20%] z-50 w-full max-w-2xl -translate-x-1/2 rounded-lg border border-[#30363d] bg-[#161b22] shadow-2xl shadow-black/80" onClick={(e) => e.stopPropagation()}>
        <Command
          className="flex h-full w-full flex-col overflow-hidden rounded-lg bg-transparent"
          shouldFilter={false}
        >
          <div className="flex items-center border-b border-[#21262d] px-3">
            <Search className="mr-2 h-4 w-4 shrink-0 text-[#7d8590]" />
            <Command.Input
              autoFocus
              value={inputValue}
              onValueChange={setInputValue}
              className="flex h-12 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-[#7d8590] disabled:cursor-not-allowed disabled:opacity-50 text-[#e6edf3] border-none focus:ring-0"
              placeholder="Search organizations, projects, bugs, or type a command..."
            />
            {isLoading && <Loader2 className="animate-spin h-4 w-4 text-[#7d8590] mr-2" />}
            <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border border-[#30363d] bg-[#21262d] px-1.5 font-mono text-[10px] font-medium text-[#7d8590]">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-[400px] overflow-y-auto p-2">
            <Command.Empty className="py-6 text-center text-sm text-[#7d8590]">
              <p>No matching results</p>
              <p className="mt-1 text-xs opacity-70">Try another keyword</p>
            </Command.Empty>

            {filteredQuickActions.length > 0 && (
              <Command.Group heading="Quick Actions" className="text-xs font-medium text-[#7d8590] px-2 py-1.5">
                {filteredQuickActions.map((action) => {
                  const Icon = action.icon;
                  return (
                    <Command.Item
                      key={action.id}
                      onSelect={() => runCommand(action.action)}
                      className={`relative flex cursor-pointer select-none items-center rounded-md px-2 py-2 text-sm outline-none data-[selected=true]:bg-[#21262d] data-[selected=true]:text-[#e6edf3] ${action.textClass || 'text-[#e6edf3]'}`}
                    >
                      <Icon className={`mr-2.5 h-4 w-4 ${action.textClass || 'text-[#7d8590]'}`} /> {action.label}
                    </Command.Item>
                  );
                })}
              </Command.Group>
            )}

            {searchResults?.results?.organizations && searchResults.results.organizations.length > 0 && (
              <Command.Group heading="Organizations" className="text-xs font-medium text-[#7d8590] px-2 py-1.5">
                {searchResults.results.organizations.map((org: SearchResultItem) => (
                  <Command.Item
                    key={org.id}
                    onSelect={() => runCommand(() => router.push(org.url))}
                    className="relative flex cursor-pointer select-none items-center justify-between rounded-md px-2 py-2 text-sm outline-none data-[selected=true]:bg-[#21262d] data-[selected=true]:text-[#e6edf3] text-[#e6edf3]"
                  >
                    <div className="flex items-center">
                      <Building2 className="mr-2.5 h-4 w-4 text-[#2f81f7]" />
                      {org.title}
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {searchResults?.results?.projects && searchResults.results.projects.length > 0 && (
              <Command.Group heading="Projects" className="text-xs font-medium text-[#7d8590] px-2 py-1.5 mt-2 border-t border-[#21262d]">
                {searchResults.results.projects.map((proj: SearchResultItem) => (
                  <Command.Item
                    key={proj.id}
                    onSelect={() => runCommand(() => router.push(proj.url))}
                    className="relative flex cursor-pointer select-none items-center justify-between rounded-md px-2 py-2 text-sm outline-none data-[selected=true]:bg-[#21262d] data-[selected=true]:text-[#e6edf3] text-[#e6edf3]"
                  >
                    <div className="flex items-center">
                      <FolderGit2 className="mr-2.5 h-4 w-4 text-purple-400" />
                      {proj.title}
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {searchResults?.results?.repositories && searchResults.results.repositories.length > 0 && (
              <Command.Group heading="Repositories" className="text-xs font-medium text-[#7d8590] px-2 py-1.5 mt-2 border-t border-[#21262d]">
                {searchResults.results.repositories.map((repo: SearchResultItem) => (
                  <Command.Item
                    key={repo.id}
                    onSelect={() => runCommand(() => router.push(repo.url))}
                    className="relative flex cursor-pointer select-none items-center justify-between rounded-md px-2 py-2 text-sm outline-none data-[selected=true]:bg-[#21262d] data-[selected=true]:text-[#e6edf3] text-[#e6edf3]"
                  >
                    <div className="flex items-center">
                      <GitMerge className="mr-2.5 h-4 w-4 text-emerald-400" />
                      <span className="flex flex-col">
                        <span>{repo.title}</span>
                        <span className="text-xs text-[#7d8590]">{repo.subtitle}</span>
                      </span>
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {searchResults?.results?.bugs && searchResults.results.bugs.length > 0 && (
              <Command.Group heading="Bugs" className="text-xs font-medium text-[#7d8590] px-2 py-1.5 mt-2 border-t border-[#21262d]">
                {searchResults.results.bugs.map((bug: SearchResultItem) => (
                  <Command.Item
                    key={bug.id}
                    onSelect={() => runCommand(() => router.push(bug.url))}
                    className="relative flex cursor-pointer select-none items-center justify-between rounded-md px-2 py-2 text-sm outline-none data-[selected=true]:bg-[#21262d] data-[selected=true]:text-[#e6edf3] text-[#e6edf3]"
                  >
                    <div className="flex items-center">
                      <Bug className="mr-2.5 h-4 w-4 text-rose-400" />
                      <span className="flex flex-col">
                        <span>{bug.subtitle} - {bug.title}</span>
                      </span>
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
            
            {searchResults?.results?.members && searchResults.results.members.length > 0 && (
              <Command.Group heading="Members" className="text-xs font-medium text-[#7d8590] px-2 py-1.5 mt-2 border-t border-[#21262d]">
                {searchResults.results.members.map((member: SearchResultItem) => (
                  <Command.Item
                    key={member.id}
                    onSelect={() => runCommand(() => router.push(member.url))}
                    className="relative flex cursor-pointer select-none items-center justify-between rounded-md px-2 py-2 text-sm outline-none data-[selected=true]:bg-[#21262d] data-[selected=true]:text-[#e6edf3] text-[#e6edf3]"
                  >
                    <div className="flex items-center">
                      <Users className="mr-2.5 h-4 w-4 text-[#7d8590]" />
                      <span className="flex flex-col">
                        <span>{member.title}</span>
                        <span className="text-xs text-[#7d8590]">{member.subtitle}</span>
                      </span>
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

          </Command.List>
        </Command>
      </div>
    </div>
  );
}
