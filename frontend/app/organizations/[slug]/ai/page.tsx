"use client";

import { Construction } from "lucide-react";

export default function PlaceholderPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] p-8 text-center space-y-6">
      <div className="w-20 h-20 rounded-2xl bg-zinc-900 border border-white/5 flex items-center justify-center">
        <Construction className="w-10 h-10 text-muted-foreground" />
      </div>
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-white">Enterprise Ai (Phase 2)</h1>
        <p className="text-muted-foreground max-w-md mx-auto">
          This enterprise capability will be securely migrated and activated in Phase 2.
        </p>
      </div>
    </div>
  );
}
