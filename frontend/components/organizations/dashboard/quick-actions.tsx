import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GitPullRequest, FolderGit2, Users2, Bug, Zap, Activity, Sparkles } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { OrganizationDashboardStats } from "@/lib/api-client";

export function QuickActions({ slug, stats }: { slug: string, stats: OrganizationDashboardStats }) {
  const getRecommendations = () => {
    const actions = [];

    // 1. Repository recommendation
    if (stats.repositories_total === 0) {
      actions.push({
        title: "Connect Repository",
        icon: GitPullRequest,
        href: `/organizations/${slug}/repositories/connect`,
        color: "text-zinc-300"
      });
    } else if (stats.repositories_indexed < stats.repositories_total) {
      actions.push({
        title: "Index Repositories",
        icon: Zap,
        href: `/organizations/${slug}/ai`,
        color: "text-yellow-400"
      });
    }

    // 2. Project recommendation
    if (stats.projects_total === 0) {
      actions.push({
        title: "Create First Project",
        icon: FolderGit2,
        href: `/organizations/${slug}/projects/new`,
        color: "text-purple-400"
      });
    } else {
      actions.push({
        title: "New Project",
        icon: FolderGit2,
        href: `/organizations/${slug}/projects/new`,
        color: "text-zinc-300"
      });
    }

    // 3. Member recommendation
    if (stats.members_total <= 1) {
      actions.push({
        title: "Invite Team Members",
        icon: Users2,
        href: `/organizations/${slug}/team/invite`,
        color: "text-blue-400"
      });
    }

    // 4. Bug recommendation
    if (stats.bugs_critical > 0) {
      actions.push({
        title: `Triage ${stats.bugs_critical} Critical Bugs`,
        icon: Bug,
        href: `/organizations/${slug}/bugs?priority=critical`,
        color: "text-rose-500"
      });
    } else if (stats.bugs_open > 0) {
      actions.push({
        title: `Review ${stats.bugs_open} Open Bugs`,
        icon: Bug,
        href: `/organizations/${slug}/bugs?status=open`,
        color: "text-rose-400"
      });
    } else {
      actions.push({
        title: "Report a Bug",
        icon: Bug,
        actionId: "report-bug",
        color: "text-zinc-300"
      });
    }
    
    // Fill up to 4 actions if needed
    if (actions.length < 4) {
      const defaults = [
        {
          title: "Manage Members",
          icon: Users2,
          href: `/organizations/${slug}/team`,
          color: "text-zinc-300"
        },
        {
          title: "View Activity",
          icon: Activity,
          href: `/organizations/${slug}`,
          color: "text-zinc-300"
        }
      ];
      for (const def of defaults) {
        if (actions.length < 4 && !actions.find(a => a.href === def.href)) {
          actions.push(def);
        }
      }
    }

    return actions.slice(0, 4);
  };

  const recommendations = getRecommendations();

  return (
    <Card className="bg-[#161b22] border-2 border-[#6e7681] shadow-[0_0_20px_rgba(110,118,129,0.15)] rounded-lg h-full flex flex-col relative overflow-hidden transition-all duration-200">
      <CardHeader className="pb-4 relative z-10 border-b border-[#21262d] bg-[#161b22]">
        <div className="flex justify-between items-center">
          <div>
            <CardTitle className="text-[14px] font-semibold text-[#e6edf3] tracking-tight mb-0.5">AI Recommendations</CardTitle>
          </div>
          <div className="flex items-center justify-center w-6 h-6 rounded-md bg-[#2f81f7]/15 border border-[#2f81f7]/30">
            <Sparkles className="w-3 h-3 text-[#2f81f7]" />
          </div>
        </div>
        <p className="text-[13px] text-[#7d8590] mt-1">Contextual actions for your workspace</p>
      </CardHeader>
      <CardContent className="space-y-3 mt-4 bg-[#161b22] flex-1 pt-2 pb-4">
        {recommendations.map((action, idx) => {
          const Icon = action.icon;
          
          if (action.actionId === "report-bug") {
            return (
              <Link key={idx} href={`/organizations/${slug}/bugs/report`} className="block group">
                <Button variant="outline" className="w-full justify-start h-10 bg-[#21262d] border-[#30363d] hover:bg-[#30363d] hover:border-[#8b949e] text-[#e6edf3] hover:text-white font-medium rounded-md transition-all shadow-sm">
                  <Icon className={`w-4 h-4 mr-3 ${action.color} group-hover:brightness-125`} />
                  <span className="text-[13px]">{action.title}</span>
                </Button>
              </Link>
            );
          }

          return (
            <Link key={idx} href={action.href!} className="block group">
              <Button variant="outline" className="w-full justify-start h-10 bg-[#21262d] border-[#30363d] hover:bg-[#30363d] hover:border-[#8b949e] text-[#e6edf3] hover:text-white font-medium rounded-md transition-all shadow-sm">
                <Icon className={`w-4 h-4 mr-3 ${action.color} group-hover:brightness-125`} />
                <span className="text-[13px]">{action.title}</span>
              </Button>
            </Link>
          );
        })}
      </CardContent>
    </Card>
  );
}
