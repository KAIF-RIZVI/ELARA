import { DashboardProject } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FolderGit2, ArrowRight, Bug } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function ProjectsWidget({ projects, slug }: { projects: DashboardProject[], slug: string }) {
  return (
    <Card className="bg-[#0c0c0c] border-white/5 shadow-none rounded-xl overflow-hidden flex flex-col h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-zinc-300 flex items-center gap-2 text-base font-medium">
            <FolderGit2 className="w-4 h-4 text-purple-400" />
            Recent Projects
          </CardTitle>
          <Link href={`/organizations/${slug}/projects`}>
            <Button variant="ghost" size="sm" className="h-8 px-2 text-xs text-zinc-400 hover:text-white">View All <ArrowRight className="w-3 h-3 ml-1" /></Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent className="p-0 flex-1 overflow-auto">
        {projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full p-8 text-center bg-zinc-950/20">
            <div className="w-12 h-12 rounded-full bg-zinc-900 border border-white/10 flex items-center justify-center mb-4">
              <FolderGit2 className="w-6 h-6 text-zinc-500" />
            </div>
            <h3 className="text-[15px] font-medium text-zinc-200 mb-1">No projects yet</h3>
            <p className="text-[13px] text-zinc-500 max-w-[250px] mx-auto mb-6">
              Create your first project to begin managing repositories and bug assignments.
            </p>
            <Link href={`/organizations/${slug}/projects/new`}>
              <Button size="sm" className="h-9 px-4 bg-zinc-100 text-zinc-900 hover:bg-white transition-all font-medium">
                Create Project
              </Button>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {projects.map(p => (
              <div key={p.id} className="p-4 hover:bg-white/[0.04] transition-colors flex items-center justify-between group cursor-pointer">
                <div>
                  <h4 className="text-sm font-medium text-white group-hover:text-primary transition-colors">{p.name}</h4>
                  <p className="text-xs text-zinc-500 mt-1">{p.repository_name || "No repository connected"}</p>
                </div>
                <div className="flex items-center gap-3">
                  {p.open_bugs > 0 && (
                    <Badge variant="outline" className="bg-rose-500/10 text-rose-400 border-rose-500/20 font-normal">
                      <Bug className="w-3 h-3 mr-1" /> {p.open_bugs} Open
                    </Badge>
                  )}
                  <Badge variant="secondary" className="bg-zinc-800 text-zinc-300 font-normal">{p.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
