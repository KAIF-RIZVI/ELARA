"use client";

import { useOrganization } from "@/contexts/organization-context";
import { useQuery } from "@tanstack/react-query";
import { fetcher, OrganizationAuditLogResponse } from "@/lib/api-client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, Activity } from "lucide-react";

export function AuditLogsTab() {
  const { organization, currentMember } = useOrganization();
  const canView = currentMember?.role === "OWNER" || currentMember?.role === "ADMIN";

  const { data: logs, isLoading } = useQuery<OrganizationAuditLogResponse[]>({
    queryKey: ["audit_logs", organization?.id],
    queryFn: () => fetcher(`/api/v1/organizations/${organization?.id}/audit-logs`),
    enabled: !!organization?.id && canView,
  });

  if (!canView) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-4">
        <Activity className="w-12 h-12 text-red-500/50" />
        <h2 className="text-xl font-medium text-white">Access Denied</h2>
        <p className="text-zinc-400">You must be an Admin or Owner to view audit logs.</p>
      </div>
    );
  }

  return (
    <Card className="bg-zinc-900/50 border-white/5 animate-in fade-in">
      <CardHeader>
        <CardTitle className="text-white">Audit Logs</CardTitle>
        <CardDescription>A complete history of actions performed in this organization</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : (
          <div className="rounded-md border border-zinc-800 bg-zinc-950/50 overflow-hidden">
            <Table>
              <TableHeader className="bg-zinc-900/80">
                <TableRow className="border-zinc-800 hover:bg-transparent">
                  <TableHead className="text-zinc-400">Time</TableHead>
                  <TableHead className="text-zinc-400">Actor</TableHead>
                  <TableHead className="text-zinc-400">Action</TableHead>
                  <TableHead className="text-zinc-400">Target Resource</TableHead>
                  <TableHead className="text-zinc-400">IP Address</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs?.length === 0 ? (
                  <TableRow className="border-zinc-800 hover:bg-transparent">
                    <TableCell colSpan={5} className="text-center py-8 text-zinc-500">
                      No audit events recorded yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  logs?.map((log) => (
                    <TableRow key={log.id} className="border-zinc-800 hover:bg-zinc-900/50">
                      <TableCell className="text-zinc-400 whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString()}
                      </TableCell>
                      <TableCell className="font-medium text-white">
                        {log.actor_name || log.actor_email || "System"}
                      </TableCell>
                      <TableCell>
                        <span className="px-2 py-1 bg-primary/10 text-primary text-xs font-mono rounded-md border border-primary/20">
                          {log.event_type}
                        </span>
                      </TableCell>
                      <TableCell className="text-zinc-300">
                        <span className="text-zinc-500 text-xs uppercase tracking-wider mr-2">{log.resource_type}</span>
                        {log.resource_id}
                      </TableCell>
                      <TableCell className="text-zinc-500 font-mono text-xs">
                        {log.ip_address || "N/A"}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
