"use client";

import { useOrganization } from "@/contexts/organization-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetcher, Repository } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Loader2, GitPullRequest, Search, Plus, ExternalLink, CheckCircle2, XCircle, RefreshCw, Trash2, Activity, GitBranch, Shield, Lock, Globe, Database, Star, GitFork, Bug } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

export default function OrganizationRepositoriesPage() {
  const queryClient = useQueryClient();
  const { organization } = useOrganization();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const installationId = searchParams.get("installation_id");
    if (installationId && organization?.slug) {
      router.push(`/organizations/${organization.slug}/repositories/connect?installation_id=${installationId}`);
    }
  }, [searchParams, organization?.slug, router]);
  
  const { data: repositories, isLoading } = useQuery<Repository[]>({
    queryKey: ["organization_repos", organization?.id],
    queryFn: () => fetcher(`/api/v1/repositories?organization_id=${organization?.id}`),
    enabled: !!organization?.id,
  });

  const syncMutation = useMutation({
    mutationFn: async (repoId: string) => {
      const res = await fetch(`/api/v1/repositories/${repoId}/sync?organization_id=${organization?.id}`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error(await res.text());
    },
    onSuccess: () => {
      // In a real app, you might optimistically update or refetch
    }
  });
  
  const refreshMutation = useMutation({
    mutationFn: async (repoId: string) => {
      const res = await fetch(`/api/v1/repositories/${repoId}/refresh?organization_id=${organization?.id}`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organization_repos", organization?.id] });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (repoId: string) => {
      const res = await fetch(`/api/v1/repositories/${repoId}?organization_id=${organization?.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error(await res.text());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organization_repos", organization?.id] });
    }
  });

  return (
    <div className="flex flex-col gap-8 pb-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Repositories</h1>
          <p className="text-muted-foreground">Manage connected enterprise codebases, indexing, and health.</p>
        </div>
        
        <Link href={`/organizations/${organization?.slug}/repositories/connect`}>
          <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
            <Plus className="w-4 h-4 mr-2" />
            Connect Repository
          </Button>
        </Link>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search repositories by name or language..."
          className="w-full bg-zinc-950 border-white/10 pl-10 text-white focus-visible:ring-primary"
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : !repositories || repositories.length === 0 ? (
        <Card className="bg-zinc-950/50 border-white/5 border-dashed">
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-white/10 flex items-center justify-center mb-6">
              <Database className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-medium text-white mb-2">No Enterprise Repositories</h3>
            <p className="text-muted-foreground max-w-md mb-6">
              Connect your first repository to enable AI intelligence, bug tracking, and automated assignments for your organization.
            </p>
            <Link href={`/organizations/${organization?.slug}/repositories/connect`}>
              <Button className="bg-white text-zinc-950 hover:bg-white/90">
                Connect your first repo
              </Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {repositories.map((repo) => (
            <Card key={repo.id} className="bg-zinc-950/80 border-white/10 overflow-hidden flex flex-col group transition-colors hover:border-white/20">
              <CardHeader className="p-5 pb-4 border-b border-white/5">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-zinc-900 border border-white/10 flex items-center justify-center">
                      <GitBranch className="w-4 h-4 text-white" />
                    </div>
                    <Badge variant="outline" className="bg-zinc-900/50 border-white/10 text-muted-foreground text-xs uppercase">
                      {repo.provider}
                    </Badge>
                  </div>
                  <div className="flex gap-2">
                    {repo.is_private || repo.visibility === "private" ? (
                      <Badge variant="outline" className="bg-amber-500/10 border-amber-500/20 text-amber-500 gap-1 rounded-sm text-[10px] uppercase tracking-wider font-semibold">
                        <Lock className="w-3 h-3" />
                        Private
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-emerald-500/10 border-emerald-500/20 text-emerald-500 gap-1 rounded-sm text-[10px] uppercase tracking-wider font-semibold">
                        <Globe className="w-3 h-3" />
                        Public
                      </Badge>
                    )}
                  </div>
                </div>
                
                <CardTitle className="text-lg font-semibold text-white mb-1 truncate flex items-center gap-2">
                  <a href={repo.html_url || `https://github.com/${repo.full_name}`} target="_blank" rel="noreferrer" className="hover:underline flex items-center gap-2">
                    {repo.full_name}
                    <ExternalLink className="w-3.5 h-3.5 text-muted-foreground hidden group-hover:block" />
                  </a>
                </CardTitle>
                
                <div className="flex items-center gap-4 text-xs text-muted-foreground mt-2">
                  {repo.language && (
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 rounded-full bg-blue-400" />
                      {repo.language}
                    </div>
                  )}
                  {repo.stars !== undefined && (
                    <div className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5" />
                      {repo.stars}
                    </div>
                  )}
                  {repo.forks !== undefined && (
                    <div className="flex items-center gap-1">
                      <GitFork className="w-3.5 h-3.5" />
                      {repo.forks}
                    </div>
                  )}
                </div>
              </CardHeader>
              
              <CardContent className="p-5 flex-1 flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Health Score</p>
                    <div className="flex items-center gap-2">
                      <Activity className={`w-4 h-4 ${
                        (repo.health_score || 0) > 80 ? 'text-emerald-500' : 
                        (repo.health_score || 0) > 50 ? 'text-amber-500' : 'text-rose-500'
                      }`} />
                      <span className="text-sm font-medium text-white">{repo.health_score || 0}/100</span>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Open Issues</p>
                    <div className="flex items-center gap-2">
                      <Bug className="w-4 h-4 text-rose-400" />
                      <span className="text-sm font-medium text-white">{repo.open_issues || 0}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground mb-1">Index Status</p>
                  <div className="flex items-center gap-2">
                    {repo.sync_status === 'COMPLETED' ? (
                      <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-xs">
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Fully Indexed
                      </Badge>
                    ) : repo.sync_status === 'SYNCING' ? (
                      <Badge variant="outline" className="bg-blue-500/10 text-blue-400 border-blue-500/20 text-xs">
                        <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                        Syncing...
                      </Badge>
                    ) : repo.sync_status === 'FAILED' ? (
                      <Badge variant="outline" className="bg-rose-500/10 text-rose-400 border-rose-500/20 text-xs">
                        <XCircle className="w-3 h-3 mr-1" />
                        Failed
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-zinc-800 text-zinc-300 border-white/10 text-xs">
                        Pending
                      </Badge>
                    )}
                  </div>
                </div>
                
                {repo.last_synced_at && (
                  <div className="mt-auto">
                    <p className="text-[11px] text-muted-foreground">
                      Last synced: {new Date(repo.last_synced_at).toLocaleString()}
                    </p>
                  </div>
                )}
              </CardContent>
              
              <CardFooter className="p-3 border-t border-white/5 bg-zinc-950 flex justify-between items-center">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-8 text-xs text-muted-foreground hover:text-white"
                  onClick={() => router.push(`/organizations/${organization?.slug}/repositories/${repo.id}`)}
                >
                  View Details
                </Button>
                
                <div className="flex items-center gap-1">
                  <Button 
                    variant="ghost" 
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-white hover:bg-white/10"
                    onClick={() => refreshMutation.mutate(repo.id)}
                    disabled={refreshMutation.isPending}
                    title="Refresh Metadata"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${refreshMutation.isPending ? 'animate-spin' : ''}`} />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-white hover:bg-white/10"
                    onClick={() => syncMutation.mutate(repo.id)}
                    disabled={syncMutation.isPending || repo.sync_status === 'SYNCING'}
                    title="Run Indexing Sync"
                  >
                    <Database className={`w-3.5 h-3.5 ${syncMutation.isPending ? 'animate-pulse' : ''}`} />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10"
                    onClick={() => {
                      if(confirm(`Disconnect ${repo.full_name} and remove all related AI indexes?`)) {
                        deleteMutation.mutate(repo.id);
                      }
                    }}
                    disabled={deleteMutation.isPending}
                    title="Disconnect Repository"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}