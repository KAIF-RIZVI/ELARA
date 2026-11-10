import { OrganizationDashboardStats } from "@/lib/api-client";
import { Users, Folder, GitBranch, Bug, Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function StatisticsGrid({ stats }: { stats: OrganizationDashboardStats }) {
  const cards = [
    { 
      title: "Members", 
      value: stats.members_total,
      subtitle: stats.members_total === 0 ? "No members yet" : (stats.members_active === 1 ? "1 Active" : `${stats.members_active} Active`),
      icon: Users, 
      color: "text-blue-400",
    },
    { 
      title: "Projects", 
      value: stats.projects_total,
      subtitle: stats.projects_total === 0 ? "Create your first project" : (stats.projects_active === 1 ? "1 Active" : `${stats.projects_active} Active`),
      icon: Folder, 
      color: "text-purple-400",
    },
    { 
      title: "Repositories", 
      value: stats.repositories_total,
      subtitle: stats.repositories_total === 0 ? "Connect a repository" : (stats.repositories_indexed === 1 ? "1 Indexed" : `${stats.repositories_indexed} Indexed`),
      icon: GitBranch, 
      color: "text-indigo-400",
    },
    { 
      title: "Open Bugs", 
      value: stats.bugs_open,
      subtitle: stats.bugs_open === 0 ? "No open bugs" : (stats.bugs_critical === 1 ? "1 Critical" : `${stats.bugs_critical} Critical`),
      icon: Bug, 
      color: "text-rose-400",
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        
        return (
          <Card key={idx} className="bg-[#161b22] border-[#30363d] shadow-sm rounded-lg overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-[#7d8590]">{card.title}</CardTitle>
              <div className={`w-8 h-8 rounded-md bg-[#21262d] border border-[#30363d] flex items-center justify-center ${card.color}`}>
                <Icon className="w-4 h-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-[#e6edf3] mb-1">
                {card.value}{(card as any).isPercentage ? '%' : ''}
              </div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-medium text-[#7d8590] truncate">{card.subtitle}</p>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
