"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { fetcher, Bug } from "@/lib/api-client";
import { useOrganization } from "@/contexts/organization-context";
import { Loader2, ArrowLeft, Bug as BugIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BugIntelligence } from "@/components/bugs/BugIntelligence";

export default function BugDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { organization } = useOrganization();
  
  const bugId = params.bugId as string;

  const { data: bug, isLoading, isError } = useQuery<Bug>({
    queryKey: ["organization", organization?.id, "bugs", bugId],
    queryFn: () => fetcher(`/api/v1/organizations/${organization?.id}/bugs/${bugId}`),
    enabled: !!organization?.id && !!bugId,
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
        <Button onClick={() => router.push(`/organizations/${organization?.slug}/bugs`)} variant="outline">
          Back to Bugs
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-8 animate-in fade-in max-w-[1200px] mx-auto w-full">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.push(`/organizations/${organization?.slug}/bugs`)}>
          <ArrowLeft className="w-5 h-5 text-zinc-400" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-white">{bug.title}</h1>
          <p className="text-zinc-500 text-sm font-mono mt-1">BUG-{bug.id.split('-')[0].toUpperCase()}</p>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Main Description */}
          <div className="bg-zinc-950/50 border border-white/5 rounded-lg p-6">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 mb-3">Description</h3>
            <p className="text-zinc-300 whitespace-pre-wrap">{bug.description || "No description provided."}</p>
          </div>
          
          {/* AI Intelligence Section */}
          <BugIntelligence bug={bug} organizationId={organization!.id} />
        </div>
        
        <div className="lg:col-span-1 flex flex-col gap-6">
          {/* Sidebar / Meta Details */}
          <div className="bg-zinc-950/50 border border-white/5 rounded-lg p-6">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 mb-4">Details</h3>
            
            <div className="space-y-4">
              <div>
                <span className="text-xs text-zinc-500">Status</span>
                <p className="text-sm text-zinc-300 font-medium mt-1">{bug.state}</p>
              </div>
              <div>
                <span className="text-xs text-zinc-500">Priority</span>
                <p className="text-sm text-zinc-300 font-medium mt-1">{bug.priority || "None"}</p>
              </div>
              <div>
                <span className="text-xs text-zinc-500">Severity</span>
                <p className="text-sm text-zinc-300 font-medium mt-1">{bug.severity}</p>
              </div>
              <div>
                <span className="text-xs text-zinc-500">Reported</span>
                <p className="text-sm text-zinc-300 font-medium mt-1">{new Date(bug.created_at).toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
