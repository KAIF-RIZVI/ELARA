"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetcher, Workspace, Bug } from "@/lib/api-client";
import { useOrganization } from "@/contexts/organization-context";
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

export default function OrganizationBugsPage() {
  const { organization } = useOrganization();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [severityFilter, setSeverityFilter] = useState<string>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");

  const [bugToDelete, setBugToDelete] = useState<Bug | null>(null);

  

  const { data: bugs, isLoading, isError, refetch } = useQuery<Bug[]>({
    queryKey: ["organization", organization?.id, "bugs"],
    queryFn: () => fetcher(`/api/v1/organizations/${organization?.id}/bugs`),
    enabled: !!organization?.id,
  });

  const deleteBugMutation = useMutation({
    mutationFn: async (bug: Bug) => {
      if (!organization?.id) throw new Error("Organization not found");
      await fetcher(`/api/v1/organizations/${organization?.id}/bugs/${bug.id}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organization", organization?.id, "bugs"] });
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
    return <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-white/10">{priority || "P3"}</span>;
  };

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <AlertTriangle className="w-12 h-12 text-rose-500/50" />
        <div className="text-center">
          <h2 className="text-xl font-semibold text-white mb-2">Unable to load bugs</h2>
          <p className="text-muted-foreground mb-6 max-w-md">Something went wrong while loading the bug queue.</p>
          <Button onClick={() => refetch()} variant="outline" className="bg-zinc-900 border-white/10 text-white hover:bg-white/5">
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
          <h1 className="text-3xl font-bold tracking-tight text-white mb-1.5">Bug Triage</h1>
          <p className="text-muted-foreground">Review, prioritize, and resolve issues for your organization.</p>
          {organization && (
            <div className="flex items-center gap-1.5 mt-3 text-xs font-medium text-zinc-500 uppercase tracking-wider">
              <span>{organization.name}</span>
              <span>&middot;</span>
              <span>Company Bugs</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-3">
          <Button 
            variant="outline" 
            size="icon"
            onClick={() => refetch()} 
            className="bg-transparent border-white/10 hover:bg-white/5 text-white"
            disabled={isLoading}
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
          <Button 
            onClick={() => router.push(`/organizations/${organization?.slug}/bugs/report`)}
            className="bg-primary text-primary-foreground hover:bg-primary/90 font-medium"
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
          <Card key={i} className="bg-zinc-950/50 border-white/5 backdrop-blur-sm">
            <CardContent className="p-4 flex flex-col justify-center">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground mb-1">
                {metric.icon}
                {metric.label}
              </div>
              <div className="text-2xl font-bold text-white">{isLoading ? "-" : metric.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filter / Search Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3 bg-zinc-900/40 p-2 rounded-lg border border-white/5">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search bugs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-zinc-950 text-white border-white/5 h-9 text-sm placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-white/20 focus-visible:border-white/10"
          />
        </div>
        
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[130px] h-9 bg-zinc-950 text-white border-white/5 text-xs font-medium focus:ring-1 focus:ring-white/20 focus:border-white/10">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent className="bg-zinc-950 border-white/10 text-white">
              <SelectItem value="ALL">All Status</SelectItem>
              <SelectItem value="OPEN">Open</SelectItem>
              <SelectItem value="TRIAGED">Triaged</SelectItem>
              <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
              <SelectItem value="RESOLVED">Resolved</SelectItem>
              <SelectItem value="CLOSED">Closed</SelectItem>
            </SelectContent>
          </Select>

          <Select value={severityFilter} onValueChange={setSeverityFilter}>
            <SelectTrigger className="w-[130px] h-9 bg-zinc-950 text-white border-white/5 text-xs font-medium focus:ring-1 focus:ring-white/20 focus:border-white/10">
              <SelectValue placeholder="Severity" />
            </SelectTrigger>
            <SelectContent className="bg-zinc-950 border-white/10 text-white">
              <SelectItem value="ALL">All Severity</SelectItem>
              <SelectItem value="CRITICAL">Critical</SelectItem>
              <SelectItem value="HIGH">High</SelectItem>
              <SelectItem value="MEDIUM">Medium</SelectItem>
              <SelectItem value="LOW">Low</SelectItem>
            </SelectContent>
          </Select>

          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="w-[120px] h-9 bg-zinc-950 text-white border-white/5 text-xs font-medium focus:ring-1 focus:ring-white/20 focus:border-white/10">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent className="bg-zinc-950 border-white/10 text-white">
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
            className="text-xs text-muted-foreground hover:text-white px-2 h-9 hover:bg-white/5"
          >
            Clear filters
          </Button>
        )}
      </div>

      {/* Table */}
      <Card className="bg-zinc-950/50 border-white/5 backdrop-blur-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-zinc-900/50 border-b border-white/5">
              <tr>
                <th className="px-6 py-4 font-medium w-1/2">Issue</th>
                <th className="px-6 py-4 font-medium whitespace-nowrap">Priority</th>
                <th className="px-6 py-4 font-medium whitespace-nowrap">Severity</th>
                <th className="px-6 py-4 font-medium whitespace-nowrap">Status</th>
                <th className="px-6 py-4 font-medium whitespace-nowrap">Created</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading || !organization?.id ? (
                // Loading Skeletons
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx} className="bg-transparent">
                    <td className="px-6 py-4">
                      <div className="flex items-start gap-3">
                        <div className="w-4 h-4 mt-1 rounded bg-zinc-800 animate-pulse flex-shrink-0" />
                        <div className="space-y-2 w-full max-w-md">
                          <div className="h-4 bg-zinc-800 rounded animate-pulse w-3/4" />
                          <div className="h-3 bg-zinc-800/50 rounded animate-pulse w-1/2" />
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4"><div className="h-5 w-8 bg-zinc-800 rounded animate-pulse" /></td>
                    <td className="px-6 py-4"><div className="h-5 w-20 bg-zinc-800 rounded animate-pulse" /></td>
                    <td className="px-6 py-4"><div className="h-5 w-24 bg-zinc-800 rounded animate-pulse" /></td>
                    <td className="px-6 py-4"><div className="h-4 w-24 bg-zinc-800 rounded animate-pulse" /></td>
                    <td className="px-6 py-4 text-right"><div className="h-8 w-8 bg-zinc-800 rounded animate-pulse ml-auto" /></td>
                  </tr>
                ))
              ) : !bugs || bugs.length === 0 ? (
                // True Empty State
                <tr>
                  <td colSpan={6} className="px-6 py-24 text-center">
                    <div className="mx-auto w-12 h-12 bg-zinc-900 border border-white/5 rounded-xl flex items-center justify-center mb-4">
                      <BugIcon className="w-5 h-5 text-zinc-500" />
                    </div>
                    <h3 className="text-lg font-medium text-white mb-1">No bugs found</h3>
                    <p className="text-muted-foreground mb-6 max-w-sm mx-auto">There are no reported issues for this organization yet.</p>
                    <Button 
                      onClick={() => router.push(`/organizations/${organization?.slug}/bugs/report`)}
                      className="bg-primary text-primary-foreground hover:bg-primary/90"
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
                    <Search className="w-8 h-8 text-zinc-600 mx-auto mb-3" />
                    <h3 className="text-base font-medium text-white mb-1">No bugs match your filters.</h3>
                    <Button variant="link" onClick={clearFilters} className="text-primary h-auto p-0">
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
                      className="bg-transparent hover:bg-white/[0.02] transition-colors cursor-pointer group"
                      onClick={() => router.push(`/organizations/${organization?.slug}/bugs/${bug.id}`)}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-start gap-3">
                          <BugIcon className="w-4 h-4 mt-0.5 text-zinc-500 flex-shrink-0" />
                          <div className="flex flex-col min-w-0">
                            <span className="font-semibold text-white group-hover:text-primary transition-colors truncate">
                              {bug.title}
                            </span>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs font-mono text-zinc-500">BUG-{shortId}</span>
                              {bug.primary_bug_type && (
                                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-sm bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 whitespace-nowrap">
                                  {bug.primary_bug_type.replace(/_/g, ' ')}
                                </span>
                              )}
                              <span className="text-xs text-muted-foreground truncate max-w-md">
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
                          <span className="text-zinc-300 font-medium whitespace-nowrap">
                            {format(new Date(bug.created_at), "MMM d, yyyy")}
                          </span>
                          <span className="text-muted-foreground whitespace-nowrap">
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
                              className="focus:bg-white/5 focus:text-white cursor-pointer"
                              onClick={() => router.push(`/organizations/${organization?.slug}/bugs/${bug.id}`)}
                            >
                              <ExternalLink className="w-4 h-4 mr-2 text-zinc-400" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem className="focus:bg-white/5 focus:text-white cursor-pointer">
                              <RefreshCw className="w-4 h-4 mr-2 text-primary" />
                              Auto-Fix
                            </DropdownMenuItem>
                            <DropdownMenuSeparator className="bg-white/10" />
                            <DropdownMenuItem 
                              className="text-rose-400 focus:text-rose-300 focus:bg-rose-500/10 cursor-pointer"
                              onClick={() => setBugToDelete(bug)}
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
              This action cannot be undone. This will permanently delete the bug report and remove it from the organization's tracking queue.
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
