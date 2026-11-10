import { DashboardAIStatus } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Terminal, Network, Search, Zap, UserPlus, FileText, Code2 } from "lucide-react";

export function AIIntelligencePanel({ status }: { status: DashboardAIStatus }) {
  const renderStatus = (s: string) => {
    switch(s.toUpperCase()) {
      case 'AVAILABLE': return <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[10px]">Available</Badge>;
      case 'PROCESSING': return <Badge variant="secondary" className="bg-amber-500/10 text-amber-400 border-amber-500/20 text-[10px] animate-pulse">Processing</Badge>;
      case 'COMING_SOON': return <Badge variant="secondary" className="bg-zinc-800 text-zinc-500 text-[10px]">Coming Soon</Badge>;
      default: return <Badge variant="secondary" className="bg-zinc-800 text-zinc-500 text-[10px]">{s}</Badge>;
    }
  };

  const aiModules = [
    { name: "GraphCodeBERT", description: "Deep code comprehension", icon: Network, status: status.graphcodebert_status, color: "text-indigo-400" },
    { name: "Semantic Search", description: "Natural language repo search", icon: Search, status: status.semantic_search_status, color: "text-blue-400" },
    { name: "Fusion Engine", description: "Multi-model reasoning", icon: Zap, status: status.fusion_engine_status, color: "text-amber-400" },
    { name: "Developer Recommendation", description: "AI-driven task assignment", icon: UserPlus, status: status.developer_recommendation_status, color: "text-rose-400" },
    { name: "LLM Analysis", description: "Automated code review", icon: FileText, status: status.llm_analysis_status, color: "text-cyan-400" },
    { name: "Repository Intelligence", description: "Architecture insights", icon: Code2, status: status.repository_intelligence_status, color: "text-emerald-400" },
  ];

  return (
    <Card className="bg-[#0c0c0c] border-white/5 shadow-none rounded-xl overflow-hidden flex flex-col h-full">
      <CardHeader>
        <div className="flex items-center gap-2">
          <CardTitle className="text-zinc-300 flex items-center gap-2 text-base font-medium">
            <Terminal className="w-4 h-4 text-primary" />
            AI Intelligence Platform
          </CardTitle>
        </div>
        <CardDescription className="text-xs mt-1">Enterprise machine learning modules status</CardDescription>
      </CardHeader>
      <CardContent className="p-4 flex-1 overflow-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {aiModules.map((module, idx) => {
            const Icon = module.icon;
            return (
              <div key={idx} className="p-3 bg-white/[0.02] border border-white/5 rounded-lg flex items-start gap-3">
                <div className={`p-2 bg-zinc-800/50 rounded-md ${module.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-medium text-white truncate">{module.name}</h4>
                  <p className="text-[10px] text-zinc-500 mt-0.5 truncate">{module.description}</p>
                </div>
                <div className="shrink-0">
                  {renderStatus(module.status)}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
