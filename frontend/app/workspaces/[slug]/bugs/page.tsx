"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetcher, Workspace, Bug } from "@/lib/api-client";
import { useWorkspace } from "@/contexts/workspace-context";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Loader2, Bug as BugIcon, AlertCircle, AlertTriangle, 
  Info, ShieldAlert, CheckCircle2, MoreVertical, 
  RefreshCw, Plus, Search, Trash2, ExternalLink
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRouter } from "next/navigation";
import { formatDistanceToNow, format } from "date-fns";

export default function WorkspaceBugsPage() {
  const { workspace } = useWorkspace();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [severityFilter, setSeverityFilter] = useState<string>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");

  const [bugToDelete, setBugToDelete] = useState<string | null>(null);
  
  const activeWorkspaceId = workspace?.id;

  const { data: bugs, isLoading, isError, refetch } = useQuery<Bug[]>({
    queryKey: ["workspace", activeWorkspaceId, "bugs"],
    queryFn: () => fetcher(`/api/v1/workspaces/${activeWorkspaceId}/bugs`),
    enabled: !!activeWorkspaceId,
  });

  const deleteBugMutation = useMutation({
    mutationFn: async (bugId: string) => {
      if (!activeWorkspaceId) throw new Error("Workspace not found");
      await fetcher(`/api/v1/workspaces/${activeWorkspaceId}/bugs/${bugId}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace", activeWorkspaceId, "bugs"] });
      setBugToDelete(null);
    },
  });

  const filteredBugs = useMemo(() => {
    if (!bugs) return [];
    let filtered = bugs;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(b => 
        b.title.toLowerCase().includes(q) || 
        (b.description && b.description.toLowerCase().includes(q))
      );
    }

    if (statusFilter !== "ALL") {
      filtered = filtered.filter(b => b.state === statusFilter);
    }
    if (severityFilter !== "ALL") {
      filtered = filtered.filter(b => b.severity === severityFilter);
    }
    if (priorityFilter !== "ALL") {
      filtered = filtered.filter(b => b.priority === priorityFilter);
    }

    // Sort by created_at descending
    return filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [bugs, searchQuery, statusFilter, severityFilter, priorityFilter]);

  const hasActiveFilters = searchQuery || statusFilter !== "ALL" || severityFilter !== "ALL" || priorityFilter !== "ALL";

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("ALL");
    setSeverityFilter("ALL");
    setPriorityFilter("ALL");
  };

  // Metrics calculation
  const metrics = useMemo(() => {
    if (!bugs) return { open: 0, critical: 0, inProgress: 0, resolved: 0 };
    return {
      open: bugs.filter(b => b.state === "OPEN").length,
      critical: bugs.filter(b => b.severity === "CRITICAL").length,
      inProgress: bugs.filter(b => b.state === "IN_PROGRESS").length,
      resolved: bugs.filter(b => b.state === "RESOLVED").length,
    };
  }, [bugs]);

  const getSeverityBadge = (severity?: string) => {
    switch (severity) {
      case 'CRITICAL': 
        return <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/20"><ShieldAlert className="w-3.5 h-3.5" /> CRITICAL</div>;
      case 'HIGH': 
        return <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-semibold bg-orange-500/15 text-orange-400 border border-orange-500/20"><AlertTriangle className="w-3.5 h-3.5" /> HIGH</div>;
      case 'MEDIUM': 
        return <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium bg-amber-500/15 text-amber-400 border border-amber-500/20"><AlertCircle className="w-3.5 h-3.5" /> MEDIUM</div>;
      case 'LOW': 
        return <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium bg-blue-500/15 text-blue-400 border border-blue-500/20"><Info className="w-3.5 h-3.5" /> LOW</div>;
      default: 
        return <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium bg-zinc-500/15 text-zinc-400 border border-zinc-500/20"><Info className="w-3.5 h-3.5" /> UNKNOWN</div>;
    }
  };

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'OPEN': 
        return <div className="flex items-center gap-2 text-zinc-300 font-medium"><div className="w-2 h-2 rounded-full bg-rose-500" /> Open</div>;
      case 'TRIAGED': 
        return <div className="flex items-center gap-2 text-zinc-300 font-medium"><div className="w-2 h-2 rounded-full bg-amber-500" /> Triaged</div>;
      case 'IN_PROGRESS': 
        return <div className="flex items-center gap-2 text-zinc-300 font-medium"><div className="w-2 h-2 rounded-full bg-blue-500" /> In Progress</div>;
      case 'RESOLVED': 
        return <div className="flex items-center gap-2 text-zinc-300 font-medium"><div className="w-2 h-2 rounded-full bg-emerald-500" /> Resolved</div>;
      case 'CLOSED': 
        return <div className="flex items-center gap-2 text-zinc-400 font-medium"><div className="w-2 h-2 rounded-full bg-zinc-500" /> Closed</div>;
      default: 
        return <div className="flex items-center gap-2 text-zinc-400 font-medium"><div className="w-2 h-2 rounded-full bg-zinc-500" /> {status || 'UNKNOWN'}</div>;
    }
  };

  const getPriorityBadge = (priority?: string) => {
    return <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-[#21262d] text-[#e6edf3] border border-[#30363d]">{priority || "P3"}</span>;
  };

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <AlertTriangle className="w-12 h-12 text-rose-500/50" />
        <div className="text-center">
          <h2 className="text-xl font-semibold text-[#e6edf3] mb-2">Unable to load bugs</h2>
          <p className="text-[#7d8590] mb-6 max-w-md">Something went wrong while loading the bug queue.</p>
          <Button onClick={() => refetch()} variant="outline" className="bg-[#21262d] border-[#30363d] text-[#e6edf3] hover:bg-[#30363d]">
            <RefreshCw className="w-4 h-4 mr-2" />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-8 animate-in fade-in duration-500 max-w-[1400px] mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#e6edf3] mb-1.5">Bug Triage</h1>
          <p className="text-[#7d8590]">Review, prioritize, and resolve issues for your workspace.</p>
          {workspace && (
            <div className="flex items-center gap-1.5 mt-3 text-xs font-medium text-[#7d8590] uppercase tracking-wider">
              <span>{workspace.slug}</span>
              <span>&middot;</span>
              <span>Personal Bugs</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-3">
          <Button 
            variant="outline" 
            size="icon"
            onClick={() => refetch()} 
            className="bg-[#21262d] border-[#30363d] hover:bg-[#30363d] text-[#7d8590] hover:text-[#e6edf3]"
            disabled={isLoading}
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
          <Button 
            onClick={() => router.push(`/workspaces/${workspace?.slug}/bugs/report`)}
            className="bg-[#238636] hover:bg-[#2ea043] text-white border border-[#238636] font-medium"
          >
            <Plus className="w-4 h-4 mr-2" />
            Report Bug
          </Button>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Open", value: metrics.open, icon: <div className="w-2 h-2 rounded-full bg-rose-500" /> },
          { label: "Critical", value: metrics.critical, icon: <ShieldAlert className="w-3.5 h-3.5 text-rose-500" /> },
          { label: "In Progress", value: metrics.inProgress, icon: <div className="w-2 h-2 rounded-full bg-blue-500" /> },
          { label: "Resolved", value: metrics.resolved, icon: <div className="w-2 h-2 rounded-full bg-emerald-500" /> },
        ].map((metric, i) => (
          <Card key={i} className="bg-[#161b22] border-[#30363d] shadow-sm rounded-lg">
            <CardContent className="p-4 flex flex-col justify-center">
              <div className="flex items-center gap-2 text-sm font-medium text-[#7d8590] mb-1">
                {metric.icon}
                {metric.label}
              </div>
              <div className="text-2xl font-bold text-[#e6edf3]">{isLoading ? "-" : metric.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filter / Search Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3 bg-[#161b22] p-2.5 rounded-lg border border-[#30363d]">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7d8590]" />
          <Input 
            placeholder="Search bugs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-[#0d1117] text-[#e6edf3] border-[#30363d] h-9 text-sm placeholder:text-[#7d8590] focus-visible:ring-1 focus-visible:ring-[#2f81f7] focus-visible:border-[#2f81f7]"
          />
        </div>
        
        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-[120px] flex-1 sm:flex-initial min-w-[90px] h-9 bg-[#0d1117] text-[#e6edf3] border-[#30363d] text-xs font-medium focus:ring-1 focus:ring-[#2f81f7]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent className="bg-[#161b22] border-[#30363d] text-[#e6edf3]">
              <SelectItem value="ALL">All Status</SelectItem>
              <SelectItem value="OPEN">Open</SelectItem>
              <SelectItem value="TRIAGED">Triaged</SelectItem>
              <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
              <SelectItem value="RESOLVED">Resolved</SelectItem>
              <SelectItem value="CLOSED">Closed</SelectItem>
            </SelectContent>
          </Select>

          <Select value={severityFilter} onValueChange={setSeverityFilter}>
            <SelectTrigger className="w-full sm:w-[120px] flex-1 sm:flex-initial min-w-[90px] h-9 bg-[#0d1117] text-[#e6edf3] border-[#30363d] text-xs font-medium focus:ring-1 focus:ring-[#2f81f7]">
              <SelectValue placeholder="Severity" />
            </SelectTrigger>
            <SelectContent className="bg-[#161b22] border-[#30363d] text-[#e6edf3]">
              <SelectItem value="ALL">All Severity</SelectItem>
              <SelectItem value="CRITICAL">Critical</SelectItem>
              <SelectItem value="HIGH">High</SelectItem>
              <SelectItem value="MEDIUM">Medium</SelectItem>
              <SelectItem value="LOW">Low</SelectItem>
            </SelectContent>
          </Select>

          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-full sm:w-[120px] flex-1 sm:flex-initial min-w-[90px] h-9 bg-[#0d1117] text-[#e6edf3] border-[#30363d] text-xs font-medium focus:ring-1 focus:ring-[#2f81f7]">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent className="bg-[#161b22] border-[#30363d] text-[#e6edf3]">
              <SelectItem value="ALL">All Priority</SelectItem>
              <SelectItem value="P0">P0</SelectItem>
              <SelectItem value="P1">P1</SelectItem>
              <SelectItem value="P2">P2</SelectItem>
              <SelectItem value="P3">P3</SelectItem>
              <SelectItem value="P4">P4</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {hasActiveFilters && (
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={clearFilters}
            className="text-xs text-[#7d8590] hover:text-[#e6edf3] px-2 h-9 hover:bg-[#21262d]"
          >
            Clear filters
          </Button>
        )}
      </div>

      {/* Table */}
      <Card className="bg-[#161b22] border-[#30363d] shadow-sm rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-[#7d8590] uppercase bg-[#161b22] border-b border-[#21262d]">
              <tr>
                <th className="px-6 py-4 font-medium w-1/2">Issue</th>
                <th className="px-6 py-4 font-medium whitespace-nowrap">Priority</th>
                <th className="px-6 py-4 font-medium whitespace-nowrap">Severity</th>
                <th className="px-6 py-4 font-medium whitespace-nowrap">Status</th>
                <th className="px-6 py-4 font-medium whitespace-nowrap">Created</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#21262d]">
              {isLoading || !activeWorkspaceId ? (
                // Loading Skeletons
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx} className="bg-transparent">
                    <td className="px-6 py-4">
                      <div className="flex items-start gap-3">
                        <div className="w-4 h-4 mt-1 rounded bg-[#21262d] animate-pulse flex-shrink-0" />
                        <div className="space-y-2 w-full max-w-md">
                          <div className="h-4 bg-[#21262d] rounded animate-pulse w-3/4" />
                          <div className="h-3 bg-[#21262d]/50 rounded animate-pulse w-1/2" />
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4"><div className="h-5 w-8 bg-[#21262d] rounded animate-pulse" /></td>
                    <td className="px-6 py-4"><div className="h-5 w-20 bg-[#21262d] rounded animate-pulse" /></td>
                    <td className="px-6 py-4"><div className="h-5 w-24 bg-[#21262d] rounded animate-pulse" /></td>
                    <td className="px-6 py-4"><div className="h-4 w-24 bg-[#21262d] rounded animate-pulse" /></td>
                    <td className="px-6 py-4 text-right"><div className="h-8 w-8 bg-[#21262d] rounded animate-pulse ml-auto" /></td>
                  </tr>
                ))
              ) : !bugs || bugs.length === 0 ? (
                // True Empty State
                <tr>
                  <td colSpan={6} className="px-6 py-24 text-center">
                    <div className="mx-auto w-12 h-12 bg-[#21262d] border border-[#30363d] rounded-xl flex items-center justify-center mb-4">
                      <BugIcon className="w-5 h-5 text-[#7d8590]" />
                    </div>
                    <h3 className="text-lg font-medium text-[#e6edf3] mb-1">No bugs found</h3>
                    <p className="text-[#7d8590] mb-6 max-w-sm mx-auto">There are no reported issues for this workspace yet.</p>
                    <Button 
                      onClick={() => router.push(`/workspaces/${workspace?.slug}/bugs/report`)}
                      className="bg-[#238636] hover:bg-[#2ea043] text-white border border-[#238636]"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Report Bug
                    </Button>
                  </td>
                </tr>
              ) : filteredBugs.length === 0 ? (
                // Filtered Empty State
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center">
                    <Search className="w-8 h-8 text-[#7d8590] mx-auto mb-3" />
                    <h3 className="text-base font-medium text-[#e6edf3] mb-1">No bugs match your filters.</h3>
                    <Button variant="link" onClick={clearFilters} className="text-[#2f81f7] h-auto p-0">
                      Clear filters
                    </Button>
                  </td>
                </tr>
              ) : (
                filteredBugs.map((bug) => {
                  const shortId = bug.id.split('-')[0].toUpperCase();
                  
                  return (
                    <tr 
                      key={bug.id} 
                      className="bg-transparent hover:bg-[#21262d]/50 transition-colors cursor-pointer group"
                      onClick={() => router.push(`/workspaces/${workspace?.slug}/bugs/${bug.id}`)}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-start gap-3">
                          <BugIcon className="w-4 h-4 mt-0.5 text-[#7d8590] flex-shrink-0" />
                          <div className="flex flex-col min-w-0">
                            <span className="font-semibold text-[#e6edf3] group-hover:text-[#2f81f7] transition-colors truncate">
                              {bug.title}
                            </span>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs font-mono text-[#7d8590]">BUG-{shortId}</span>
                              {bug.primary_bug_type && (
                                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-sm bg-[#2f81f7]/10 text-[#2f81f7] border border-[#2f81f7]/20 whitespace-nowrap">
                                  {bug.primary_bug_type.replace(/_/g, ' ')}
                                </span>
                              )}
                              <span className="text-xs text-[#7d8590] truncate max-w-md">
                                {bug.description}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {getPriorityBadge(bug.priority)}
                      </td>
                      <td className="px-6 py-4">
                        {getSeverityBadge(bug.severity)}
                      </td>
                      <td className="px-6 py-4">
                        {getStatusBadge(bug.state)}
                      </td>
                      <td className="px-6 py-4 text-xs">
                        <div className="flex flex-col">
                          <span className="text-[#e6edf3] font-medium whitespace-nowrap">
                            {format(new Date(bug.created_at), "MMM d, yyyy")}
                          </span>
                          <span className="text-[#7d8590] whitespace-nowrap">
                            {formatDistanceToNow(new Date(bug.created_at), { addSuffix: true })}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger className="flex items-center justify-center h-8 w-8 rounded-md text-[#7d8590] hover:text-[#e6edf3] hover:bg-[#21262d] border border-transparent hover:border-[#30363d] transition-all focus:outline-none cursor-pointer">
                            <MoreVertical className="w-4 h-4" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48 bg-[#161b22] border border-[#30363d] text-[#e6edf3] p-1.5 rounded-lg shadow-xl">
                            <DropdownMenuItem 
                              className="focus:bg-[#21262d] focus:text-[#e6edf3] cursor-pointer"
                              onClick={() => router.push(`/workspaces/${workspace?.slug}/bugs/${bug.id}`)}
                            >
                              <ExternalLink className="w-4 h-4 mr-2 text-[#7d8590]" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem className="focus:bg-[#21262d] focus:text-[#e6edf3] cursor-pointer">
                              <RefreshCw className="w-4 h-4 mr-2 text-[#2f81f7]" />
                              Auto-Fix
                            </DropdownMenuItem>
                            <DropdownMenuSeparator className="bg-[#21262d]" />
                            <DropdownMenuItem 
                              className="text-rose-400 focus:text-rose-300 focus:bg-rose-500/10 cursor-pointer"
                              onClick={() => setBugToDelete(bug.id)}
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Delete Bug
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <AlertDialog open={!!bugToDelete} onOpenChange={(open) => !open && setBugToDelete(null)}>
        <AlertDialogContent className="bg-zinc-950 border-white/10">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400">
              This action cannot be undone. This will permanently delete the bug report and remove it from the workspace's tracking queue.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-transparent text-white hover:bg-white/5 border-white/10">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => bugToDelete && deleteBugMutation.mutate(bugToDelete)}
              className="bg-rose-600 text-white hover:bg-rose-700"
              disabled={deleteBugMutation.isPending}
            >
              {deleteBugMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Trash2 className="w-4 h-4 mr-2" />}
              Delete Bug
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}