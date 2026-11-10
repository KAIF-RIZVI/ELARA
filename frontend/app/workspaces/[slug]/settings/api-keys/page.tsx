"use client";

import React, { useState } from "react";
import { useWorkspace } from "@/contexts/workspace-context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Copy, AlertTriangle, Key, Trash2 } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetcher } from "@/lib/api-client";
import { format } from "date-fns";

interface APIKey {
  id: string;
  name: string;
  prefix: string;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

export default function WorkspaceAPIKeysPage() {
  const { workspace, currentMember } = useWorkspace();
  const queryClient = useQueryClient();
  const [createName, setCreateName] = useState("");
  const [createRepoId, setCreateRepoId] = useState<string>("none");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newKeyData, setNewKeyData] = useState<{ raw_key: string, name: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const canManageKeys = currentMember?.role === "OWNER" || currentMember?.role === "ADMIN";

  const { data: apiKeys, isLoading } = useQuery<APIKey[]>({
    queryKey: ["workspace_api_keys", workspace?.id],
    queryFn: () => fetcher(`/api/v1/workspaces/${workspace?.id}/api-keys`),
    enabled: !!workspace?.id && canManageKeys,
  });

  const { data: repositories } = useQuery<any[]>({
    queryKey: ["workspace_repositories", workspace?.id],
    queryFn: () => fetcher(`/api/v1/repositories?workspace_id=${workspace?.id}`),
    enabled: !!workspace?.id,
  });

  const createKey = useMutation({
    mutationFn: (payload: { name: string, repository_id?: string }) => fetcher(`/api/v1/workspaces/${workspace?.id}/api-keys`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
    onSuccess: (data: any) => {
      setNewKeyData(data);
      queryClient.invalidateQueries({ queryKey: ["workspace_api_keys", workspace?.id] });
      setCreateName("");
    },
  });

  const revokeKey = useMutation({
    mutationFn: (keyId: string) => fetcher(`/api/v1/workspaces/${workspace?.id}/api-keys/${keyId}`, {
      method: "DELETE",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workspace_api_keys", workspace?.id] });
    },
  });

  const handleCopy = () => {
    if (newKeyData?.raw_key) {
      navigator.clipboard.writeText(newKeyData.raw_key);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCloseModal = () => {
    setIsCreateOpen(false);
    setNewKeyData(null);
    setCreateRepoId("none");
  };

  if (!canManageKeys) {
    return (
      <div className="flex h-[400px] items-center justify-center text-muted-foreground">
        You do not have permission to manage API keys.
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Key className="w-8 h-8 text-primary" />
            API Keys
          </h1>
          <p className="text-muted-foreground mt-2">
            Manage programmatic access to this workspace. Keep your keys secure.
          </p>
        </div>
        
        <Dialog open={isCreateOpen} onOpenChange={(open) => {
          if (!open && newKeyData) {
            // Prevent closing by clicking outside if key is shown
            return;
          }
          setIsCreateOpen(open);
        }}>
          <DialogTrigger
            render={
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Generate New Key
              </Button>
            }
          />
          <DialogContent className={newKeyData ? "sm:max-w-md" : "sm:max-w-sm"}>
            <DialogHeader>
              <DialogTitle>{newKeyData ? "Your New API Key" : "Generate API Key"}</DialogTitle>
              <DialogDescription>
                {newKeyData 
                  ? "This is the only time you will see this key. Please copy it and store it securely." 
                  : "Give your API key a descriptive name to help you identify it later."}
              </DialogDescription>
            </DialogHeader>

            {newKeyData ? (
              <div className="space-y-4 py-4">
                <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-md flex gap-3 text-yellow-600 dark:text-yellow-400">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  <p className="text-sm">You won't be able to see this key again after you close this window.</p>
                </div>
                
                <div className="flex items-center gap-2">
                  <Input readOnly value={newKeyData.raw_key} className="font-mono text-sm bg-black/5" />
                  <Button variant="secondary" onClick={handleCopy} className="shrink-0">
                    {copied ? "Copied!" : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
                <DialogFooter>
                  <Button onClick={handleCloseModal} className="w-full">I have saved this key</Button>
                </DialogFooter>
              </div>
            ) : (
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Key Name</label>
                    <Input 
                      placeholder="e.g., CI/CD Pipeline, Zapier Integration" 
                      value={createName} 
                      onChange={(e) => setCreateName(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Map to Repository (Optional)</label>
                    <select
                      className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      value={createRepoId}
                      onChange={(e) => setCreateRepoId(e.target.value)}
                    >
                      <option value="none">No default repository</option>
                      {repositories?.map(repo => (
                        <option key={repo.id} value={repo.id}>
                          {repo.full_name}
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-muted-foreground">
                      This repository will be used as the default repository for bugs received through this API key. Individual bug reports can override this mapping by providing a repository_id.
                    </p>
                  </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                  <Button 
                    disabled={!createName.trim() || createKey.isPending} 
                    onClick={() => createKey.mutate({ name: createName, repository_id: createRepoId === "none" ? undefined : createRepoId })}
                  >
                    {createKey.isPending ? "Generating..." : "Generate Key"}
                  </Button>
                </DialogFooter>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>

      <Card className="bg-white/5 border-white/10 backdrop-blur-sm">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-white/10 hover:bg-transparent">
                <TableHead>Name</TableHead>
                <TableHead>Prefix</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Last Used</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    Loading API keys...
                  </TableCell>
                </TableRow>
              ) : !apiKeys || apiKeys.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No API keys found. Generate one to get started.
                  </TableCell>
                </TableRow>
              ) : (
                apiKeys.map((key) => (
                  <TableRow key={key.id} className="border-white/10">
                    <TableCell className="font-medium text-foreground">{key.name}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{key.prefix}•••••••••••••••••</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {format(new Date(key.created_at), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {key.last_used_at ? format(new Date(key.last_used_at), "MMM d, yyyy") : "Never"}
                    </TableCell>
                    <TableCell>
                      {key.revoked_at ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-500/10 text-red-500">
                          Revoked
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-500/10 text-green-500">
                          Active
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {!key.revoked_at && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-500 hover:text-red-400 hover:bg-red-500/10"
                          onClick={() => {
                            if (confirm(`Are you sure you want to revoke the key "${key.name}"? This action cannot be undone and will immediately break any integrations using this key.`)) {
                              revokeKey.mutate(key.id);
                            }
                          }}
                          disabled={revokeKey.isPending}
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Revoke
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="bg-zinc-950/50 border-white/5">
        <CardHeader>
          <CardTitle className="text-lg">Integration Guide</CardTitle>
          <CardDescription>This API key allows your application to submit bugs directly into this ELARA workspace via our external intake API.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="bg-black/50 border border-white/10 rounded-md p-4 overflow-x-auto">
            <pre className="text-sm text-zinc-300 font-mono">
{`curl -X POST https://api.elara.dev/api/v1/intake/bugs \\
  -H "X-API-Key: <your_workspace_api_key>" \\
  -H "Content-Type: application/json" \\
  -H "Idempotency-Key: <unique_request_id>" \\
  -d '{
    "title": "Database connection timeout",
    "description": "The primary database failed to connect after 30 seconds.",
    "priority": "P1",
    "severity": "HIGH",
    "environment": { "region": "us-east-1", "service": "auth" },
    "reproduction_steps": "1. Deploy auth service\\n2. Attempt login\\n3. Observe timeout",
    "expected_behavior": "Should connect in < 1s",
    "actual_behavior": "Connection times out after 30s",
    "reporter_metadata": { "system": "datadog-monitor-123" }
}'`}
            </pre>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

