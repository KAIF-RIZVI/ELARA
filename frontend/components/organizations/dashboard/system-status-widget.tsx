import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Server, Database, Activity, Cpu, CheckCircle2 } from "lucide-react";

export function SystemStatusWidget() {
  const systems = [
    {
      name: "Vector Database",
      detail: "Qdrant Vector Store",
      icon: Database,
    },
    {
      name: "API Services",
      detail: "FastAPI Backend",
      icon: Activity,
    },
    {
      name: "AI Engine",
      detail: "GraphCodeBERT-LLM",
      icon: Cpu,
    }
  ];

  return (
    <Card className="bg-[#161b22] border-[#30363d] shadow-sm rounded-lg overflow-hidden flex flex-col h-full relative">
      <CardHeader className="pb-4 border-b border-[#21262d]">
        <div className="flex items-center justify-between">
          <CardTitle className="text-[#e6edf3] flex items-center gap-2 text-base font-medium">
            <Server className="w-4 h-4 text-[#7d8590]" />
            System Status
          </CardTitle>
          <div className="flex items-center gap-2 px-2 py-0.5 rounded-full bg-[#21262d] border border-[#30363d]">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#3fb950] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#3fb950]"></span>
            </span>
            <span className="text-[10px] font-semibold text-[#7d8590] uppercase tracking-widest">Live</span>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-5 flex-1 relative">
        <div className="relative space-y-6">
          {/* Vertical line connector that connects the icons perfectly */}
          <div className="absolute left-[19px] top-[24px] bottom-[24px] w-[2px] bg-[#21262d]" />

          {systems.map((system, idx) => (
            <div key={idx} className="relative flex items-center justify-between group">
              <div className="flex items-center gap-4">
                <div className="relative z-10 flex items-center justify-center w-10 h-10 rounded-full bg-[#21262d] border border-[#30363d] shadow-inner group-hover:border-[#8b949e] transition-colors">
                  <system.icon className="w-4 h-4 text-[#7d8590] group-hover:text-[#e6edf3] transition-colors" />
                </div>
                <div>
                  <p className="text-[13px] font-medium text-[#e6edf3]">{system.name}</p>
                  <p className="text-[11px] text-[#7d8590] mt-0.5">{system.detail}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-1.5 bg-[#21262d] px-2 py-1 rounded border border-[#30363d]">
                <CheckCircle2 className="w-3 h-3 text-[#3fb950]" />
                <span className="text-[10px] font-medium text-[#7d8590] tracking-wide uppercase">Operational</span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
