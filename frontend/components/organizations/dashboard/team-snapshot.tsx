import { DashboardMember } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Users, ArrowRight, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function TeamSnapshot({ members, slug }: { members: DashboardMember[], slug: string }) {
  return (
    <Card className="bg-[#0c0c0c] border-white/5 shadow-none rounded-xl overflow-hidden flex flex-col h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-zinc-300 flex items-center gap-2 text-base font-medium">
            <Users className="w-4 h-4 text-blue-400" />
            Active Team
          </CardTitle>
          <Link href={`/organizations/${slug}/team`}>
            <Button variant="ghost" size="sm" className="h-8 px-2 text-xs text-zinc-400 hover:text-white">Directory <ArrowRight className="w-3 h-3 ml-1" /></Button>
          </Link>
        </div>
      </CardHeader>
      <CardContent className="p-4 flex-1 overflow-auto">
        {members.length === 0 ? (
          <div className="text-center text-sm text-zinc-500 py-8">No active members found</div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {members.map(m => (
              <div key={m.user_id} className="flex items-center justify-between p-3 bg-white/[0.02] border border-white/5 rounded-lg hover:bg-white/[0.04] transition-colors cursor-pointer group">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Avatar className="w-10 h-10 border border-white/10 group-hover:border-primary/50 transition-colors">
                      <AvatarImage src={m.avatar_url || ""} />
                      <AvatarFallback className="bg-zinc-800 text-xs">{m.full_name ? m.full_name.substring(0, 2).toUpperCase() : "US"}</AvatarFallback>
                    </Avatar>
                    <div className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-zinc-900 ${
                      m.availability_status === 'Available' ? 'bg-emerald-500' : 'bg-amber-500'
                    }`} />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-white group-hover:text-primary transition-colors">{m.full_name}</h4>
                    <div className="flex items-center gap-2 mt-0.5">
                      <ShieldCheck className="w-3 h-3 text-zinc-500" />
                      <span className="text-[10px] text-zinc-500 uppercase">{m.role}</span>
                    </div>
                  </div>
                </div>
                
                {/* Future AI Placeholder */}
                <div className="hidden md:flex flex-col items-end opacity-0 group-hover:opacity-100 transition-opacity">
                  <Badge variant="outline" className="bg-zinc-800/50 border-white/5 text-[9px] text-zinc-500 px-1.5 py-0">Score {m.developer_score || 0}</Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
