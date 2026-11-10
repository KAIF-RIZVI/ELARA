"use client";

import { useWorkspace } from "@/contexts/workspace-context";

export default function WorkspaceActivityPage() {
  const { workspace, isLoading } = useWorkspace();

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground animate-pulse">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Recent Activity</h1>
          <p className="text-muted-foreground">
            Complete log of all activities across your {workspace?.name} repositories.
          </p>
        </div>
      </div>
      
      <div className="flex items-center justify-center h-64 border border-white/10 rounded-xl bg-white/5 backdrop-blur-sm">
        <p className="text-muted-foreground">Activity logs will be fully integrated here shortly.</p>
      </div>
    </div>
  );
}
