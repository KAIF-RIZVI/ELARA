"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { fetcher, Bug } from "@/lib/api-client";
import { useWorkspace } from "@/contexts/workspace-context";
import { Loader2, ArrowLeft, Bug as BugIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BugIntelligence } from "@/components/bugs/BugIntelligence";

export default function WorkspaceBugDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { workspace } = useWorkspace();
  
  const bugId = params.bugId as string;

  const { data: bug, isLoading, isError } = useQuery<Bug>({
    queryKey: ["workspace", workspace?.id, "bugs", bugId],
    queryFn: () => fetcher(`/api/v1/workspaces/${workspace?.id}/bugs/${bugId}`),
    enabled: !!workspace?.id && !!bugId,
  });

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !bug) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
        <BugIcon className="w-12 h-12 text-rose-500/50" />
        <h2 className="text-xl font-semibold text-white">Bug not found</h2>
        <Button onClick={() => router.push(`/workspaces/${workspace?.slug}/bugs`)} variant="outline">
          Back to Bugs
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-8 animate-in fade-in max-w-[1200px] mx-auto w-full">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.push(`/workspaces/${workspace?.slug}/bugs`)} className="text-[#7d8590] hover:text-[#e6edf3] hover:bg-[#21262d]">
          <ArrowLeft className="w-5 h-5 text-[#7d8590]" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-[#e6edf3]">{bug.title}</h1>
          <p className="text-[#7d8590] text-sm font-mono mt-1">BUG-{bug.id.split('-')[0].toUpperCase()}</p>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Main Description */}
          <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-6 shadow-sm">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[#7d8590] mb-3">Description</h3>
            <p className="text-[#e6edf3] whitespace-pre-wrap leading-relaxed">{bug.description || "No description provided."}</p>
          </div>
          
          {/* AI Intelligence Section */}
          <BugIntelligence bug={bug} workspaceId={workspace!.id} />
        </div>
        
        <div className="lg:col-span-1 flex flex-col gap-6">
          {/* Sidebar / Meta Details */}
          <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-6 shadow-sm">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[#7d8590] mb-4">Details</h3>
            
            <div className="space-y-4">
              <div>
                <span className="text-xs text-[#7d8590]">Status</span>
                <p className="text-sm text-[#e6edf3] font-medium mt-1">{bug.state}</p>
              </div>
              <div>
                <span className="text-xs text-[#7d8590]">Priority</span>
                <p className="text-sm text-[#e6edf3] font-medium mt-1">{bug.priority || "None"}</p>
              </div>
              <div>
                <span className="text-xs text-[#7d8590]">Severity</span>
                <p className="text-sm text-[#e6edf3] font-medium mt-1">{bug.severity}</p>
              </div>
              <div>
                <span className="text-xs text-[#7d8590]">Reported</span>
                <p className="text-sm text-[#e6edf3] font-medium mt-1">{new Date(bug.created_at).toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
