import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GitPullRequest, Users2, Bug, Search, Zap, Code } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function WorkspaceQuickActions({ slug, workspace }: { slug: string, workspace: any }) {
  const getRecommendations = () => {
    const actions = [];

    // 1. Repository recommendation
    if (workspace?.repositories_count === 0) {
      actions.push({
        title: "Connect First Repository",
        icon: GitPullRequest,
        href: `/workspaces/${slug}/repositories/connect`,
        color: "text-zinc-300"
      });
    } else {
      actions.push({
        title: "Search Codebase",
        icon: Search,
        href: `/workspaces/${slug}/search`,
        color: "text-purple-400"
      });
    }

    // 2. Member recommendation
    if (workspace?.members_count <= 1) {
      actions.push({
        title: "Invite Collaborators",
        icon: Users2,
        href: `/workspaces/${slug}/settings/members`,
        color: "text-blue-400"
      });
    }

    // 3. AI Credits / General
    if (workspace?.ai_credits_remaining < 50) {
      actions.push({
        title: "Top up AI Credits",
        icon: Zap,
        href: `/workspaces/${slug}/settings/billing`,
        color: "text-yellow-400"
      });
    }

    // Fill up to 3 actions
    if (actions.length < 3) {
      const defaults = [
        {
          title: "Triaged Bugs",
          icon: Bug,
          href: `/workspaces/${slug}/bugs`,
          color: "text-rose-400"
        },
        {
          title: "Manage Repositories",
          icon: Code,
          href: `/workspaces/${slug}/repositories`,
          color: "text-zinc-300"
        }
      ];
      for (const def of defaults) {
        if (actions.length < 3 && !actions.find(a => a.href === def.href)) {
          actions.push(def);
        }
      }
    }

    return actions.slice(0, 3);
  };

  const actions = getRecommendations();

  return (
    <Card className="col-span-1 bg-[#161b22] border-2 border-[#6e7681] shadow-[0_0_20px_rgba(110,118,129,0.15)] rounded-lg overflow-hidden h-full min-h-[380px] flex flex-col transition-all duration-200">
      <CardHeader className="pb-4 border-b border-[#21262d]">
        <CardTitle className="text-lg font-semibold text-[#e6edf3] mb-1">Quick Actions</CardTitle>
        <p className="text-sm text-[#7d8590]">Jump straight into your workflow</p>
      </CardHeader>
      <CardContent className="space-y-3 pt-4 flex-1">
        {actions.map((action, i) => {
          const Icon = action.icon;
          return (
            <Link key={i} href={action.href} className="block w-full">
              <Button variant="outline" className="w-full justify-start h-12 bg-[#21262d] border-[#30363d] hover:border-[#8b949e] hover:bg-[#30363d] text-[#e6edf3] font-medium rounded-md transition-all duration-200 group relative overflow-hidden">
                <Icon className={`w-4 h-4 mr-3 relative z-10 ${action.color} group-hover:scale-110 transition-transform duration-200`} />
                <span className="relative z-10 group-hover:text-white transition-colors">{action.title}</span>
              </Button>
            </Link>
          );
        })}
      </CardContent>
    </Card>
  );
}
