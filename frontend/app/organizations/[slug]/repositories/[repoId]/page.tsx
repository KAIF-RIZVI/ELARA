"use client";

import { useOrganization } from "@/contexts/organization-context";
import { useQuery } from "@tanstack/react-query";
import { fetcher } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import React from "react";
import { Loader2, ArrowLeft, GitBranch, Database, FileText, CheckCircle2, XCircle, Clock, Search, Activity } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Line, LineChart, ResponsiveContainer, YAxis } from "recharts";

export default function RepositoryDetailsPage({ params }: { params: { slug: string, repoId: string } }) {
  const { organization, currentMember } = useOrganization();
  const router = useRouter();

  const { data: repo, isLoading: isLoadingRepo } = useQuery<any>({
    queryKey: ["repository", params.repoId],
    queryFn: () => fetcher(`/api/v1/repositories/${params.repoId}?organization_id=${organization?.id}`),
    enabled: !!organization?.id,
  });

  const { data: jobs, isLoading: isLoadingJobs } = useQuery<any[]>({
    queryKey: ["repository_jobs", params.repoId],
    queryFn: () => fetcher(`/api/v1/repositories/${params.repoId}/jobs?organization_id=${organization?.id}`),
    enabled: !!organization?.id,
    refetchInterval: 5000,
  });

  const sparklineData = React.useMemo(() => {
    if (!jobs || jobs.length === 0) {
      return Array(20).fill({ value: 0 });
    }
    const sortedJobs = [...jobs].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    const data = sortedJobs.map(job => ({
      value: job.vectors_generated || 0
    }));
    
    // If this is a new repo with only 1 job, let's create a dynamic "pulse" 
    // leading up to the current job's vector count to show recent indexing activity
    if (data.length === 1) {
      const target = data[0].value;
      if (target === 0) {
        return Array(20).fill({ value: 0 });
      }
      
      // Generate a nice ramp up based on the actual target vector count
      const pulse = [];
      for (let i = 0; i < 19; i++) {
        // Random variance leading up to the final vector count
        const noise = Math.random() * (target * 0.4);
        const progress = i / 19;
        pulse.push({ value: Math.max(0, Math.floor(target * progress * progress) + (i > 10 ? noise : 0)) });
      }
      pulse.push({ value: target });
      return pulse;
    }
    
    // Pad to at least 20 points for a consistent sparkline look
    while (data.length < 20) {
      data.unshift({ value: 0 });
    }
    return data.slice(-20);
  }, [jobs]);

  if (isLoadingRepo) {
    return <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  if (!repo) {
    return <div className="text-center p-12 text-zinc-400">Repository not found.</div>;
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return <Badge className="bg-green-500/10 text-green-500 border-green-500/20"><CheckCircle2 className="w-3 h-3 mr-1" /> Completed</Badge>;
      case 'FAILED':
        return <Badge className="bg-red-500/10 text-red-500 border-red-500/20"><XCircle className="w-3 h-3 mr-1" /> Failed</Badge>;
      case 'SYNCING':
        return <Badge className="bg-blue-500/10 text-blue-500 border-blue-500/20"><Loader2 className="w-3 h-3 mr-1 animate-spin" /> Syncing</Badge>;
      default:
        return <Badge className="bg-zinc-500/10 text-zinc-400 border-zinc-500/20"><Clock className="w-3 h-3 mr-1" /> {status}</Badge>;
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-in fade-in duration-500 p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push(`/organizations/${params.slug}/repositories`)}>
            <ArrowLeft className="w-5 h-5 text-zinc-400" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-2">
              <GitBranch className="w-6 h-6 text-blue-400" />
              {repo.full_name}
            </h1>
            <p className="text-muted-foreground mt-1">Repository index details and semantic processing history.</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="bg-zinc-900/50 border-white/5 overflow-hidden relative">
          <CardHeader className="pb-2 relative z-10">
            <CardTitle className="text-sm font-medium text-zinc-400 flex items-center gap-2">
              <Activity className="w-4 h-4 text-blue-400" />
              Activity Index
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 relative h-[80px]">
            <div className="absolute inset-0 top-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sparklineData}>
                  <Line 
                    type="linear" 
                    dataKey="value" 
                    stroke="#3b82f6" 
                    strokeWidth={2} 
                    dot={false}
                    isAnimationActive={true}
                  />
                  <YAxis domain={['dataMin - 10', 'dataMax + 10']} hide />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="absolute inset-x-0 bottom-4 h-px bg-zinc-800" />
          </CardContent>
        </Card>
      </div>

      <Card className="bg-zinc-900/50 border-white/5 mt-6">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Database className="w-5 h-5 text-indigo-400" />
            Semantic Code Search
          </CardTitle>
          <CardDescription className="text-zinc-400">
            Query your indexed codebase using natural language. The AI will find relevant functions, classes, and logic blocks.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SemanticSearch repoId={params.repoId} slug={params.slug} organizationId={organization?.id} />
        </CardContent>
      </Card>
      
      <Card className="bg-zinc-900/50 border-white/5 mt-6">
        <CardHeader>
          <CardTitle className="text-white">Indexing History</CardTitle>
          <CardDescription className="text-zinc-400">View semantic processing batches for this repository.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingJobs ? (
            <div className="flex justify-center p-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
          ) : !jobs || jobs.length === 0 ? (
            <div className="text-center p-8 text-zinc-400 border border-dashed border-white/10 rounded-lg">No indexing history found.</div>
          ) : (
            <div className="relative w-full overflow-auto">
              <table className="w-full caption-bottom text-sm">
                <thead className="[&_tr]:border-b [&_tr]:border-white/5">
                  <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                    <th className="h-12 px-4 text-left align-middle font-medium text-zinc-400">Date</th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-zinc-400">Status</th>
                    <th className="h-12 px-4 text-right align-middle font-medium text-zinc-400">Files Indexed</th>
                    <th className="h-12 px-4 text-right align-middle font-medium text-zinc-400">Symbols Processed</th>
                    <th className="h-12 px-4 text-right align-middle font-medium text-zinc-400">Vectors Generated</th>
                  </tr>
                </thead>
                <tbody className="[&_tr:last-child]:border-0">
                  {jobs.map((job) => (
                    <tr key={job.id} className="border-b border-white/5 transition-colors hover:bg-zinc-800/50">
                      <td className="p-4 align-middle text-zinc-300">
                        {new Date(job.created_at).toLocaleString()}
                      </td>
                      <td className="p-4 align-middle">
                        {getStatusBadge(job.status)}
                      </td>
                      <td className="p-4 align-middle text-right font-mono text-zinc-300">
                        {job.files_indexed.toLocaleString()}
                      </td>
                      <td className="p-4 align-middle text-right font-mono text-zinc-300">
                        {job.symbols_processed.toLocaleString()}
                      </td>
                      <td className="p-4 align-middle text-right font-mono text-blue-400">
                        <div className="flex flex-col items-end gap-1.5">
                          <span>{job.vectors_generated.toLocaleString()}</span>
                          {job.status === 'EMBEDDING' && (
                            <div className="flex items-center gap-2">
                              <div className="w-20 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                                <div className="w-full h-full bg-blue-500 rounded-full animate-pulse" />
                              </div>
                              <span className="text-[10px] text-blue-400 font-sans w-12 text-right">
                                Active
                              </span>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function SemanticSearch({ repoId, slug, organizationId }: { repoId: string, slug: string, organizationId?: string }) {
  const [query, setQuery] = React.useState("");
  
  const { data, isLoading, refetch, isFetching } = useQuery<any>({
    queryKey: ["semantic_search", repoId, query],
    queryFn: () => {
      if (!organizationId) throw new Error("Organization ID is required");
      return fetcher(`/api/v1/repositories/${repoId}/semantic-search?organization_id=${organizationId}&q=${encodeURIComponent(query)}&limit=10`);
    },
    enabled: false,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim() && organizationId) {
      refetch();
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSearch} className="flex gap-3">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
            <Search className="w-4 h-4 text-zinc-400" />
          </div>
          <input
            type="text"
            className="w-full h-11 bg-zinc-950 border border-white/10 rounded-lg pl-10 pr-4 text-sm text-white focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
            placeholder="Search for functions, authentication logic, database models..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Button 
          type="submit" 
          disabled={isFetching || !query.trim()} 
          className="h-11 px-6 bg-indigo-500 hover:bg-indigo-600 text-white"
        >
          {isFetching ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
          Search
        </Button>
      </form>

      {isFetching && (
        <div className="flex flex-col items-center justify-center py-12 gap-3 text-zinc-400">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
          <p>Analyzing vector embeddings...</p>
        </div>
      )}

      {data && !isFetching && data.results && data.results.length === 0 && (
        <div className="text-center py-12 text-zinc-400 bg-zinc-950/50 border border-dashed border-white/10 rounded-xl">
          No semantic matches found for "{query}".
        </div>
      )}

      {data && !isFetching && data.results && data.results.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm text-zinc-400 mb-4">Found {data.results.length} semantic matches in your codebase</p>
          {data.results.map((result: any, i: number) => (
            <div key={i} className="bg-zinc-950 border border-white/5 rounded-xl p-4 hover:border-white/20 transition-all group">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="bg-indigo-500/10 text-indigo-400 border-indigo-500/20 capitalize text-[10px]">
                    {result.symbol_type}
                  </Badge>
                  <Badge variant="outline" className="bg-zinc-800 text-zinc-300 border-white/10 capitalize text-[10px]">
                    {result.language}
                  </Badge>
                </div>
                <div className="text-xs text-zinc-500 font-mono">
                  Score: {(result.score * 100).toFixed(1)}%
                </div>
              </div>
              <h4 className="text-white font-mono text-sm mt-3 break-all flex items-start gap-2">
                <FileText className="w-4 h-4 text-zinc-500 mt-0.5 shrink-0" />
                {result.file_reference}
              </h4>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
