import { DashboardRepository } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GitPullRequest, ArrowRight, GitBranch, GitCommit, Database, Sparkles } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function RepositoriesWidget({ repos, slug }: { repos: DashboardRepository[], slug: string }) {
  const getProviderIcon = (provider: string) => {
    const p = provider.toLowerCase();
    if (p.includes('github')) return <GitBranch className="w-4 h-4" />;
    if (p.includes('gitlab')) return <GitCommit className="w-4 h-4" />;
    return <Database className="w-4 h-4" />;
  };

  return (
    <Card className="bg-[#0c0c0c] border-white/5 shadow-none rounded-xl overflow-hidden flex flex-col h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-zinc-300 flex items-center gap-2 text-base font-medium">
            <GitPullRequest className="w-4 h-4 text-emerald-400" />
            Connected Repositories
          </CardTitle>
          <Link href={`/organizations/${slug}/repositories`}>
            <Button variant="ghost" size="sm" className="h-8 px-2 text-xs text-zinc-400 hover:text-white">View All <ArrowRight className="w-3 h-3 ml-1" /></Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent className="p-0 flex-1 overflow-auto">
        {repos.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center bg-zinc-950/20">
            <div className="w-12 h-12 rounded-full bg-zinc-900 border border-white/10 flex items-center justify-center mb-4">
              <GitPullRequest className="w-6 h-6 text-zinc-500" />
            </div>
            <h3 className="text-[15px] font-medium text-zinc-200 mb-1">No repositories connected</h3>
            <p className="text-[13px] text-zinc-500 max-w-[250px] mx-auto mb-6">
              Connect a repository to enable AI-powered bug triage and health monitoring.
            </p>
            <Link href={`/organizations/${slug}/repositories/connect`}>
              <Button size="sm" className="h-9 px-4 bg-zinc-100 text-zinc-900 hover:bg-white transition-all font-medium">
                Connect Repository
              </Button>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {repos.map(r => (
              <div key={r.id} className="p-4 hover:bg-white/[0.04] transition-colors flex items-center justify-between group cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="text-zinc-400 p-2 bg-zinc-800/50 rounded-md">
                    {getProviderIcon(r.provider)}
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-white group-hover:text-primary transition-colors">{r.full_name}</h4>
                    <p className="text-xs text-zinc-500 mt-1 flex items-center gap-2">
                      {r.visibility} • {r.language || "Unknown language"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {r.ai_ready ? (
                    <Badge variant="outline" className="bg-indigo-500/10 text-indigo-400 border-indigo-500/20 font-normal">
                      <Sparkles className="w-3 h-3 mr-1" /> AI Ready
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="bg-zinc-800 text-zinc-400 font-normal text-[10px]">
                      {r.index_status}
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
