import { DashboardActivity, DashboardActivityType } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, Shield, Users, GitMerge, FileCode, CheckCircle2, UserPlus, GitPullRequest, Bug, Brain, ArrowRight } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function ActivityTimeline({ activities, slug, isWorkspace = false }: { activities: DashboardActivity[], slug: string, isWorkspace?: boolean }) {
  const getIconInfo = (type: DashboardActivityType) => {
    switch (type) {
      case 'invitation_created': return { icon: <UserPlus className="w-3.5 h-3.5" />, color: "text-zinc-400", bg: "bg-zinc-800/50" };
      case 'invitation_accepted': return { icon: <Users className="w-3.5 h-3.5" />, color: "text-emerald-400", bg: "bg-emerald-500/10" };
      case 'invitation_revoked': return { icon: <Users className="w-3.5 h-3.5" />, color: "text-zinc-500", bg: "bg-zinc-800/30" };
      case 'member_joined': return { icon: <CheckCircle2 className="w-3.5 h-3.5" />, color: "text-emerald-400", bg: "bg-emerald-500/10" };
      case 'project_created': return { icon: <FolderGit2 className="w-3.5 h-3.5" />, color: "text-purple-400", bg: "bg-purple-500/10" };
      case 'repository_connected': return { icon: <GitPullRequest className="w-3.5 h-3.5" />, color: "text-blue-400", bg: "bg-blue-500/10" };
      case 'repository_disconnected': return { icon: <GitMerge className="w-3.5 h-3.5" />, color: "text-zinc-500", bg: "bg-zinc-800/50" };
      case 'bug_created': return { icon: <Bug className="w-3.5 h-3.5" />, color: "text-rose-400", bg: "bg-rose-500/10" };
      case 'bug_assigned': return { icon: <Bug className="w-3.5 h-3.5" />, color: "text-amber-400", bg: "bg-amber-500/10" };
      case 'bug_closed': return { icon: <CheckCircle2 className="w-3.5 h-3.5" />, color: "text-emerald-400", bg: "bg-emerald-500/10" };
      case 'ai_analysis_completed': return { icon: <Brain className="w-3.5 h-3.5" />, color: "text-orange-400", bg: "bg-orange-500/10" };
      default: return { icon: <Activity className="w-3.5 h-3.5" />, color: "text-zinc-400", bg: "bg-zinc-800/50" };
    }
  };

  // Need FolderGit2 since we used it above
  const FolderGit2 = FileCode;

  return (
    <Card className="bg-black border-2 border-[#6e7681] shadow-[0_0_20px_rgba(110,118,129,0.15)] rounded-lg overflow-hidden flex flex-col h-full relative transition-all duration-200">
      <CardHeader className="pb-4 border-b border-[#21262d] bg-black">
        <div className="flex items-center justify-between">
          <CardTitle className="text-[#e6edf3] flex items-center gap-2 text-base font-medium">
            <Activity className="w-4 h-4 text-[#7d8590]" />
            Recent Activity
          </CardTitle>
          <Link href={isWorkspace ? `/workspaces/${slug}/activity` : `/organizations/${slug}/activity`}>
            <Button variant="ghost" size="sm" className="h-8 px-2 text-xs text-[#7d8590] hover:text-[#e6edf3] hover:bg-[#21262d]">View All <ArrowRight className="w-3 h-3 ml-1" /></Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent className="p-5 flex-1 overflow-y-auto [&::-webkit-scrollbar]:hidden">
        {activities.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-8">
            <div className="w-10 h-10 rounded-full bg-[#21262d] border border-[#30363d] flex items-center justify-center mb-3">
              <Activity className="w-5 h-5 text-[#7d8590]" />
            </div>
            <h3 className="text-[14px] font-medium text-[#e6edf3] mb-1">No recent activity</h3>
            <p className="text-xs text-[#7d8590] max-w-[200px] mx-auto">
              {isWorkspace ? "Workspace activity will appear here when you start working." : "Organization activity will appear here when members start working."}
            </p>
          </div>
        ) : (
          <div className="relative">
            {activities.map((a, idx) => {
              const iconInfo = getIconInfo(a.type);
              
              // Generate dynamic titles if the backend provides generic ones
              let displayTitle = a.title;
              let displayDesc = a.description;

              if (displayTitle === "Activity" || !displayTitle) {
                switch (a.type) {
                  case 'invitation_created': displayTitle = "Sent an invitation"; break;
                  case 'invitation_accepted': displayTitle = "Accepted an invitation"; break;
                  case 'invitation_revoked': displayTitle = "Revoked an invitation"; break;
                  case 'member_joined': displayTitle = "Joined the organization"; break;
                  case 'project_created': displayTitle = "Created a new project"; break;
                  case 'repository_connected': displayTitle = "Connected a repository"; break;
                  case 'repository_disconnected': displayTitle = "Disconnected a repository"; break;
                  case 'bug_created': displayTitle = "Reported a bug"; break;
                  case 'bug_assigned': displayTitle = "Assigned a bug"; break;
                  case 'bug_closed': displayTitle = "Resolved a bug"; break;
                  case 'ai_analysis_completed': displayTitle = "Completed AI analysis"; break;
                  default: displayTitle = "Performed an action"; break;
                }
              }

              if (!displayDesc) {
                switch (a.type) {
                  case 'member_joined': displayDesc = "Added to the organization workspace"; break;
                  case 'project_created': displayDesc = "Initialized a new workspace project"; break;
                  case 'repository_connected': displayDesc = "Linked a new codebase"; break;
                  case 'bug_created': displayDesc = "A new issue was reported"; break;
                  case 'bug_closed': displayDesc = "Issue was marked as resolved"; break;
                }
              }

              return (
                <div key={a.id} className="relative flex gap-4 group pb-6 last:pb-0">
                  {/* Timeline connector line */}
                  {idx !== activities.length - 1 && (
                    <div className="absolute left-[18px] top-10 bottom-[-8px] w-px bg-[#21262d] group-hover:bg-[#30363d] transition-colors duration-200" />
                  )}

                  <div className="relative z-10 shrink-0 mt-0.5">
                    <Avatar className="w-9 h-9 border border-[#30363d] shadow-sm transition-all duration-200 group-hover:scale-105">
                      <AvatarImage src={a.actor_avatar || ""} />
                      <AvatarFallback className="bg-[#21262d] text-[10px] text-[#e6edf3]">{a.actor ? a.actor.substring(0, 2).toUpperCase() : "SY"}</AvatarFallback>
                    </Avatar>
                  </div>
                  
                  <div className="flex-1 min-w-0 flex flex-col justify-start pt-0.5">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-medium text-[13px] text-[#e6edf3] group-hover:text-white transition-colors">
                          {a.actor || "System"}
                        </span>
                        <span className="text-[13px] text-[#7d8590]">
                          {displayTitle.toLowerCase()}
                        </span>
                      </div>
                      <div className={`shrink-0 flex items-center justify-center w-6 h-6 rounded-md ${iconInfo.bg} ${iconInfo.color} transition-transform duration-200 group-hover:scale-110`}>
                        {iconInfo.icon}
                      </div>
                    </div>
                    
                    {displayDesc && (
                      <p className="text-[12px] text-[#7d8590] mt-1 leading-snug line-clamp-2 pr-8">{displayDesc}</p>
                    )}
                    
                    <span className="text-[10px] text-zinc-600 mt-1.5 font-medium tracking-wide uppercase" suppressHydrationWarning>
                      {a.created_at ? new Date(a.created_at).toLocaleString([], {month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit'}) : "Just now"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
