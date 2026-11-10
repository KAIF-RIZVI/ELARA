"use client";

import { Construction } from "lucide-react";

export default function PlaceholderPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] p-8 text-center space-y-6">
      <div className="w-20 h-20 rounded-2xl bg-[#161b22] border border-[#30363d] flex items-center justify-center shadow-sm">
        <Construction className="w-10 h-10 text-[#7d8590]" />
      </div>
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-[#e6edf3]">AI Playground (Coming Soon)</h1>
        <p className="text-[#7d8590] max-w-md mx-auto">
          The personal AI assistant is currently being provisioned.
        </p>
      </div>
    </div>
  );
}
