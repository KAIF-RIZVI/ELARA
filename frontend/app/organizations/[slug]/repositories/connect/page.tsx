"use client";

import { useState, useEffect } from "react";
import { useOrganization } from "@/contexts/organization-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Loader2, ArrowLeft, GitBranch, Search, CheckCircle2, Lock, Check } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";

export default function ConnectRepositoryPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { organization } = useOrganization();
  const [selectedRepos, setSelectedRepos] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showPicker, setShowPicker] = useState(true);

  const { data: discoveryData, isLoading: isDiscoveryLoading, error: discoveryError, refetch: refetchDiscovery } = useQuery({
    queryKey: ["github_repositories", organization?.id],
    queryFn: async () => {
      const res = await fetch(`/api/v1/github/repositories?organization_id=${organization?.id}`, {
        credentials: "include"
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.detail || "FAILED_TO_FETCH");
      }
      return res.json();
    },
    enabled: !!organization?.id,
    retry: false
  });

  // Refetch when returning to the tab (e.g. hitting back button from GitHub)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refetchDiscovery();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    // Also refetch on mount just in case bfcache was used
    refetchDiscovery();
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [refetchDiscovery]);

  const connectAppMutation = useMutation({
    mutationFn: async (installationId: string) => {
      const res = await fetch(`/api/v1/github/connect?organization_id=${organization?.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ installation_id: installationId })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Failed to complete GitHub App installation");
      }
      return res.json();
    },
    onSuccess: () => {
      router.replace(`/organizations/${organization?.slug}/repositories/connect`);
      refetchDiscovery();
    }
  });

  useEffect(() => {
    const installationId = searchParams.get("installation_id");
    if (installationId && organization?.id && !connectAppMutation.isPending && !connectAppMutation.isSuccess) {
      connectAppMutation.mutate(installationId);
    }
  }, [searchParams, organization?.id]);

  const connectDevMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/v1/github/connect/dev?organization_id=${organization?.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ pat: "dev-mock-pat" })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Failed to connect");
      }
      return res.json();
    },
    onSuccess: () => {
      refetchDiscovery();
    }
  });

  const disconnectMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/v1/github/disconnect?organization_id=${organization?.id}`, {
        method: "DELETE",
        credentials: "include"
      });
      if (!res.ok) throw new Error("Failed to disconnect");
      return res.json();
    },
    onSuccess: () => {
      setShowPicker(false);
      refetchDiscovery();
    }
  });

  const batchImportMutation = useMutation({
    mutationFn: async (repoIds: string[]) => {
      const res = await fetch(`/api/v1/repositories/batch?organization_id=${organization?.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ github_repository_ids: repoIds })
      });
      if (!res.ok) throw new Error("Failed to import repositories");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organization_repos", organization?.id] });
      window.location.href = `/organizations/${organization?.slug}/repositories`;
    },
    onError: (err) => {
      alert("Error importing repository: " + err.message);
    }
  });

  const isNotConnected = discoveryError && (discoveryError as Error).message.includes("GITHUB_NOT_CONNECTED");
  
  // Helper to safely format backend errors
  const getErrorMessage = (err: Error) => {
    const msg = err.message;
    if (msg.includes("GITHUB_DEV_PAT_ENABLED")) return "GitHub integration is not configured for this environment.";
    if (msg.includes("GITHUB_INSTALLATION_INVALID") || msg.includes("GITHUB_INSTALLATION_REVOKED")) return "GitHub access has been revoked. Reconnect GitHub to continue.";
    if (msg.includes("GITHUB_RATE_LIMITED")) return "GitHub is temporarily rate-limiting requests. Please try again shortly.";
    if (msg.includes("GITHUB_NOT_CONNECTED")) return "GitHub integration is not connected.";
    return "We couldn't complete the GitHub connection. Please try again.";
  };

  const toggleRepo = (id: string) => {
    setSelectedRepos(prev => 
      prev.includes(id) ? prev.filter(r => r !== id) : [...prev, id]
    );
  };

  const filteredRepos = discoveryData?.repositories?.filter((repo: any) => 
    repo.full_name.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  return (
    <div className="max-w-3xl mx-auto py-12">
      <Link 
        href={`/organizations/${organization?.slug}/repositories`}
        className="inline-flex items-center text-sm text-muted-foreground hover:text-white transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Repositories
      </Link>

      <Card className="bg-zinc-950 border-white/10">
        <CardHeader className="pb-6 border-b border-white/5">
          <CardTitle className="text-2xl font-bold text-white">GitHub Integration</CardTitle>
          {isNotConnected && (
            <CardDescription className="text-muted-foreground mt-1">
              Connect your GitHub organization to ELARA
            </CardDescription>
          )}
        </CardHeader>

        {isDiscoveryLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin mb-4 text-primary" />
            <p>Loading GitHub integration status...</p>
          </div>
        ) : isNotConnected ? (
          <CardContent className="py-8">
            <div className="flex flex-col items-center text-center max-w-md mx-auto">
              <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mb-6 border border-white/10">
                <GitBranch className="w-8 h-8 text-white" />
              </div>
              <p className="text-muted-foreground text-sm mb-6">
                Securely connect GitHub and choose which repositories<br/>ELARA can access.
              </p>
              
              <div className="flex flex-col gap-4 w-full">
                <Button 
                  onClick={() => window.location.href = `${process.env.NEXT_PUBLIC_GITHUB_APP_URL || "https://github.com/apps/elara/installations/new"}?state=${organization?.slug}`} 
                  disabled={connectAppMutation.isPending}
                  className="w-full bg-white text-zinc-950 hover:bg-white/90 h-11 font-medium"
                >
                  {connectAppMutation.isPending ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Connecting...</>
                  ) : (
                    <><GitBranch className="w-4 h-4 mr-2" /> Connect GitHub</>
                  )}
                </Button>
                {connectAppMutation.isError && (
                  <p className="text-rose-400 text-xs text-center mt-2">
                    {getErrorMessage(connectAppMutation.error as Error)}
                  </p>
                )}
                
                <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    Secure GitHub App authorization.<br/>You choose which repositories ELARA can access.
                  </span>
                </div>
              </div>

              {process.env.NODE_ENV === "development" && (
                <div className="mt-8 pt-6 border-t border-white/5 w-full flex flex-col items-center">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground mb-3">Development Only</span>
                  <Button 
                    variant="outline" 
                    onClick={() => connectDevMutation.mutate()}
                    disabled={connectDevMutation.isPending}
                    className="w-full bg-transparent border-white/10 text-muted-foreground hover:text-white h-11"
                  >
                    {connectDevMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <GitBranch className="w-4 h-4 mr-2" />}
                    Connect with Development PAT
                  </Button>
                  {connectDevMutation.isError && (
                    <p className="text-rose-400 text-xs mt-3">{getErrorMessage(connectDevMutation.error as Error)}</p>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        ) : discoveryError && !isNotConnected ? (
          <CardContent className="py-16 text-center">
            <div className="text-rose-400 p-4 bg-rose-500/10 rounded-lg inline-block border border-rose-500/20 text-sm">
              {getErrorMessage(discoveryError as Error)}
            </div>
            <div className="mt-6">
               <Button variant="outline" onClick={() => disconnectMutation.mutate()}>
                 Reconnect GitHub
               </Button>
            </div>
          </CardContent>
        ) : (
          <>
            <CardHeader className="pt-6 pb-4 border-b border-white/5 bg-zinc-900/20">
              <CardTitle className="text-lg">Repositories</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input 
                    placeholder="Search repositories..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 bg-zinc-900 border-white/10 text-white"
                  />
                </div>
              </div>

              <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {filteredRepos.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground text-sm">
                    No repositories found.
                  </div>
                ) : (
                  filteredRepos.map((repo: any) => {
                    const repoId = repo.github_repository_id;
                    const isSelected = selectedRepos.includes(repoId);
                    return (
                      <div 
                        key={repoId}
                        onClick={() => toggleRepo(repoId)}
                        className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-colors ${
                          isSelected ? 'bg-primary/10 border-primary/50' : 'bg-zinc-900/50 border-white/5 hover:border-white/20'
                        }`}
                      >
                        <div>
                          <p className={`font-medium ${isSelected ? 'text-white' : 'text-zinc-300'}`}>
                            {repo.full_name}
                          </p>
                          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                            <span>{repo.owner?.login || organization?.slug}</span>
                            <span>•</span>
                            <span>{repo.language || 'Unknown'}</span>
                            <span>•</span>
                            <span>{repo.private ? 'Private' : 'Public'}</span>
                            <span>•</span>
                            <span>Updated {new Date(repo.updated_at || Date.now()).toLocaleDateString()}</span>
                          </div>
                        </div>
                        {isSelected ? <CheckCircle2 className="w-5 h-5 text-primary" /> : <div className="w-5 h-5 rounded-full border border-white/20" />}
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
            <CardFooter className="pt-6 border-t border-white/5 bg-zinc-950/50 justify-between items-center">
              <div className="flex items-center gap-4">
                <span className="text-sm text-muted-foreground">
                  Selected: {selectedRepos.length}
                </span>
                <Button 
                  variant="outline" 
                  onClick={() => disconnectMutation.mutate()}
                  disabled={disconnectMutation.isPending}
                  size="sm"
                  className="bg-transparent border-white/10 text-rose-400 hover:text-rose-400 hover:bg-rose-500/10"
                >
                  {disconnectMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : "Disconnect"}
                </Button>
              </div>
              <div className="flex gap-3">
                <Button
                  onClick={() => batchImportMutation.mutate(selectedRepos)}
                  disabled={selectedRepos.length === 0 || batchImportMutation.isPending}
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  {batchImportMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                  Import Selected
                </Button>
              </div>
            </CardFooter>
          </>
        )}
      </Card>
    </div>
  );
}
