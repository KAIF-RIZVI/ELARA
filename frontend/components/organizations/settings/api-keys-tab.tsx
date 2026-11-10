"use client";

import React, { useState } from "react";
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

interface OrganizationApiKeysTabProps {
  organizationId: string;
  canManageKeys: boolean;
}

export function OrganizationApiKeysTab({ organizationId, canManageKeys }: OrganizationApiKeysTabProps) {
  const queryClient = useQueryClient();
  const [createName, setCreateName] = useState("");
  const [createRepoId, setCreateRepoId] = useState<string>("none");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newKeyData, setNewKeyData] = useState<{ raw_key: string, name: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const { data: apiKeys, isLoading } = useQuery<APIKey[]>({
    queryKey: ["organization_api_keys", organizationId],
    queryFn: () => fetcher(`/api/v1/organizations/${organizationId}/api-keys`),
    enabled: !!organizationId && canManageKeys,
  });

  const { data: repositories } = useQuery<any[]>({
    queryKey: ["organization_repositories", organizationId],
    queryFn: () => fetcher(`/api/v1/repositories?organization_id=${organizationId}`),
    enabled: !!organizationId,
  });

  const createKey = useMutation({
    mutationFn: (payload: { name: string, repository_id?: string }) => fetcher(`/api/v1/organizations/${organizationId}/api-keys`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
    onSuccess: (data: any) => {
      setNewKeyData(data);
      queryClient.invalidateQueries({ queryKey: ["organization_api_keys", organizationId] });
      setCreateName("");
    },
  });

  const revokeKey = useMutation({
    mutationFn: (keyId: string) => fetcher(`/api/v1/organizations/${organizationId}/api-keys/${keyId}`, {
      method: "DELETE",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organization_api_keys", organizationId] });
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
      <div className="flex h-[400px] items-center justify-center text-muted-foreground border border-white/10 bg-zinc-900/50 rounded-lg">
        You do not have permission to manage API keys.
      </div>
    );
  }
return (
    <Card className="bg-zinc-900/50 border-white/5">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-white flex items-center gap-2">
            <Key className="w-5 h-5 text-primary" />
            Bug Intake API Keys
          </CardTitle>
          <CardDescription className="text-zinc-400 mt-2">
            Generate and manage API keys for your external integrations to automatically report bugs into this organization.
          </CardDescription>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={(open) => {
          if (!open && newKeyData) return;
          setIsCreateOpen(open);
        }}>
          <DialogTrigger>
            <Button className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2">
              <Plus className="w-4 h-4" />
              Create new secret key
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-zinc-950 border border-zinc-800 text-white sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Create new secret key</DialogTitle>
              <DialogDescription className="text-zinc-400">
                This key will have permissions to create bugs in your Organization.
              </DialogDescription>
            </DialogHeader>

            {!newKeyData ? (
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Name</label>
                    <Input 
                      placeholder="e.g. Production iOS App" 
                      value={createName}
                      onChange={(e) => setCreateName(e.target.value)}
                      className="bg-zinc-900 border-zinc-800"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Map to Repository (Optional)</label>
                    <select
                      className="flex h-10 w-full items-center justify-between rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50 text-white"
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
                    <p className="text-xs text-zinc-400">
                      This repository will be used as the default repository for bugs received through this API key. Individual bug reports can override this mapping by providing a repository_id.
                    </p>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsCreateOpen(false)} className="border-zinc-800 hover:bg-zinc-800">Cancel</Button>
                    <Button 
                      onClick={() => createKey.mutate({ name: createName, repository_id: createRepoId === "none" ? undefined : createRepoId })} 
                      disabled={!createName || createKey.isPending}
                      className="bg-primary text-primary-foreground hover:bg-primary/90"
                    >
                      {createKey.isPending ? "Creating..." : "Create secret key"}
                    </Button>
                  </DialogFooter>
                </div>
            ) : (
              <div className="space-y-4 py-4">
                <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-md flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-yellow-500 shrink-0 mt-0.5" />
                  <div className="text-sm text-yellow-200/80">
                    <p className="font-medium text-yellow-500 mb-1">Please save this secret key.</p>
                    For security reasons, you won&apos;t be able to view it again. If you lose this key, you&apos;ll need to generate a new one.
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">{newKeyData.name}</label>
                  <div className="flex gap-2">
                    <Input 
                      value={newKeyData.raw_key} 
                      readOnly 
                      className="bg-zinc-900 border-zinc-800 font-mono text-sm text-green-400"
                    />
                    <Button variant="outline" onClick={handleCopy} className="border-zinc-800 hover:bg-zinc-800 w-24">
                      {copied ? "Copied!" : <><Copy className="w-4 h-4 mr-2" /> Copy</>}
                    </Button>
                  </div>
                </div>
                <DialogFooter className="mt-6">
                  <Button onClick={handleCloseModal} className="w-full bg-zinc-800 hover:bg-zinc-700 text-white">
                    I have saved my secret key
                  </Button>
                </DialogFooter>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <div className="border border-white/5 rounded-md overflow-hidden bg-zinc-950/50">
          <Table>
            <TableHeader className="bg-zinc-900/50">
              <TableRow className="border-white/5 hover:bg-transparent">
                <TableHead className="text-zinc-400">NAME</TableHead>
                <TableHead className="text-zinc-400">SECRET KEY</TableHead>
                <TableHead className="text-zinc-400">CREATED</TableHead>
                <TableHead className="text-zinc-400">LAST USED</TableHead>
                <TableHead className="text-zinc-400 w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow className="border-white/5 hover:bg-transparent">
                  <TableCell colSpan={5} className="h-24 text-center text-zinc-500">Loading keys...</TableCell>
                </TableRow>
              ) : apiKeys?.length === 0 ? (
                <TableRow className="border-white/5 hover:bg-transparent">
                  <TableCell colSpan={5} className="h-24 text-center text-zinc-500">No API keys found. Create one to get started.</TableCell>
                </TableRow>
              ) : (
                apiKeys?.map((key) => (
                  <TableRow key={key.id} className="border-white/5 hover:bg-white/5">
                    <TableCell className="font-medium text-white">{key.name}</TableCell>
                    <TableCell className="font-mono text-xs text-zinc-400">{key.prefix}••••••••••••••••••••••••</TableCell>
                    <TableCell className="text-zinc-400">{format(new Date(key.created_at), 'MMM d, yyyy')}</TableCell>
                    <TableCell className="text-zinc-400">
                      {key.last_used_at ? format(new Date(key.last_used_at), 'MMM d, yyyy') : 'Never'}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-zinc-400 hover:text-red-400 hover:bg-red-400/10"
                        onClick={() => {
                          if (confirm(`Are you sure you want to revoke the key "${key.name}"? This action cannot be undone.`)) {
                            revokeKey.mutate(key.id);
                          }
                        }}
                        disabled={revokeKey.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
